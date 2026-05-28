using Microsoft.AspNetCore.SignalR;
using System;
using System.Collections.Concurrent;
using System.Threading.Tasks;

namespace MidnightLanterns.Hubs
{
    // 1. Our Data Model: Stores the message and its creation time
    public class LanternData
    {
        public required string Message { get; set; }
        public DateTime CreatedAt { get; set; }
    }

    public class LanternHub : Hub
    {
        // 2. The Storage Queue: A thread-safe collection to hold our lanterns in memory.
        // It is 'static' so it persists across all users and connections.
        private static readonly ConcurrentQueue<LanternData> _activeLanterns = new();

        // Set the lifespan to 12 hours
        private static readonly TimeSpan _lifespan = TimeSpan.FromHours(12);

        // 3. The Greeting: This runs automatically when a NEW user opens the website
        public override async Task OnConnectedAsync()
        {
            CleanupOldLanterns();

            // Send all active lanterns from the last 12 hours to the person who just connected
            foreach (var lantern in _activeLanterns)
            {
                // 'Clients.Caller' ensures we only send this history to the new user, 
                // not to everyone else who already has them on their screen.
                await Clients.Caller.SendAsync("ReceiveLantern", lantern.Message);
            }

            await base.OnConnectedAsync();
        }

        // 4. The Release: This runs when a user clicks the "Release" button
        public async Task ReleaseLantern(string message)
        {
            CleanupOldLanterns();

            // Save the new lantern to the server's memory with the current UTC time
            _activeLanterns.Enqueue(new LanternData
            {
                Message = message,
                CreatedAt = DateTime.UtcNow
            });

            // Broadcast it to everyone currently connected (just like before)
            await Clients.All.SendAsync("ReceiveLantern", message);
        }

        // 5. The Cleanup Helper: Removes any lanterns older than 12 hours
        // 5. The Cleanup Helper: Removes old lanterns AND enforces the sky limit
        private void CleanupOldLanterns()
        {
            var cutoffTime = DateTime.UtcNow.Subtract(_lifespan);

            // Rule 1: Remove anything older than 12 hours
            while (_activeLanterns.TryPeek(out var oldest) && oldest.CreatedAt < cutoffTime)
            {
                _activeLanterns.TryDequeue(out _);
            }

            // Rule 2: Strictly limit the server memory to 15 lanterns
            // If 20 people release a lantern, we only keep the 15 most recent ones.
            while (_activeLanterns.Count > 15)
            {
                _activeLanterns.TryDequeue(out _);
            }
        }
    }
}