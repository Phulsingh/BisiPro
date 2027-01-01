using BisiPro.Api.BackgroundServices;
using BisiPro.Api.Hubs;
using BisiPro.Application.Interfaces;

namespace BisiPro.Api.DependencyInjection
{
    public static class ApiServiceRegistration
    {
        /// <summary>Live auctions: SignalR and the timer.</summary>
        public static IServiceCollection AddLiveAuctions(
            this IServiceCollection services)
        {
            services.AddSignalR();

            services.AddSingleton<AuctionTimerSignal>();
            services.AddSingleton<IAuctionNotifier, SignalRAuctionNotifier>();
            services.AddHostedService<AuctionTimerService>();

            return services;
        }
    }
}
