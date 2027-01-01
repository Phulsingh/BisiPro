namespace BisiPro.Api.BackgroundServices
{
    /// <summary>Wakes the auction timer when an auction has changed.</summary>
    public sealed class AuctionTimerSignal : IDisposable
    {
        private readonly SemaphoreSlim _semaphore = new(0);

        public void Notify()
        {
            _semaphore.Release();
        }

        /// <summary>Waits for a change, but not longer than the given time.</summary>
        public Task WaitAsync(
            TimeSpan timeout,
            CancellationToken cancellationToken)
        {
            return _semaphore.WaitAsync(timeout, cancellationToken);
        }

        public void Dispose()
        {
            _semaphore.Dispose();
        }
    }
}
