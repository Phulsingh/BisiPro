using BisiPro.Application.Features.Auctions.Commands.CloseEndedAuctions;
using BisiPro.Application.Features.Auctions.Commands.PauseLiveAuctions;
using MediatR;

namespace BisiPro.Api.BackgroundServices
{
    /// <summary>
    /// Sells an auction as soon as its count ends. It sleeps until the next count
    /// ends or an auction changes, so it does not query the database all the time.
    ///
    /// The timer and SignalR both work inside one server. Running several copies
    /// of the API needs a SignalR backplane first.
    /// </summary>
    public class AuctionTimerService : BackgroundService
    {
        // Also checked without a signal, in case one was missed
        private static readonly TimeSpan MaximumWait = TimeSpan.FromMinutes(1);
        private static readonly TimeSpan MinimumWait = TimeSpan.FromMilliseconds(20);
        private static readonly TimeSpan RetryDelay = TimeSpan.FromSeconds(5);

        private readonly IServiceScopeFactory _scopeFactory;
        private readonly AuctionTimerSignal _signal;
        private readonly ILogger<AuctionTimerService> _logger;

        public AuctionTimerService(
            IServiceScopeFactory scopeFactory,
            AuctionTimerSignal signal,
            ILogger<AuctionTimerService> logger)
        {
            _scopeFactory = scopeFactory;
            _signal = signal;
            _logger = logger;
        }

        /// <summary>
        /// Runs before the API accepts requests, so no boli can be placed until
        /// the auctions from before the restart are paused.
        /// </summary>
        public override async Task StartAsync(
            CancellationToken cancellationToken)
        {
            var pausedCount = await SendAsync(
                new PauseLiveAuctionsCommand(),
                cancellationToken);

            if (pausedCount > 0)
            {
                _logger.LogWarning(
                    "Paused {Count} live auctions after a restart",
                    pausedCount);
            }

            await base.StartAsync(cancellationToken);
        }

        protected override async Task ExecuteAsync(
            CancellationToken stoppingToken)
        {
            while (!stoppingToken.IsCancellationRequested)
            {
                try
                {
                    var nextEnd = await SendAsync(
                        new CloseEndedAuctionsCommand(),
                        stoppingToken);

                    await _signal.WaitAsync(
                        GetWait(nextEnd),
                        stoppingToken);
                }
                catch (OperationCanceledException)
                    when (stoppingToken.IsCancellationRequested)
                {
                    return;
                }
                catch (Exception exception)
                {
                    // An error here must not stop the timer or the API
                    _logger.LogError(
                        exception,
                        "The auction timer failed and will try again");

                    await Task.Delay(RetryDelay, stoppingToken)
                        .ConfigureAwait(ConfigureAwaitOptions.SuppressThrowing);
                }
            }
        }

        private static TimeSpan GetWait(DateTime? nextEnd)
        {
            if (nextEnd == null)
            {
                return MaximumWait;
            }

            var wait = nextEnd.Value - DateTime.UtcNow;

            return wait < MinimumWait ? MinimumWait
                : wait > MaximumWait ? MaximumWait
                : wait;
        }

        private async Task<TResponse> SendAsync<TResponse>(
            IRequest<TResponse> request,
            CancellationToken cancellationToken)
        {
            await using var scope = _scopeFactory.CreateAsyncScope();

            var mediator = scope.ServiceProvider
                .GetRequiredService<IMediator>();

            return await mediator.Send(request, cancellationToken);
        }
    }
}
