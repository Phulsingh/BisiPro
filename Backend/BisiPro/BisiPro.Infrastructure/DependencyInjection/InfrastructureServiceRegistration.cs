using BisiPro.Application.Interfaces;
using BisiPro.Application.Interfaces.Repositories;
using BisiPro.Infrastructure.AI.Gemini;
using BisiPro.Infrastructure.Authentication;
using BisiPro.Infrastructure.Email;
using BisiPro.Infrastructure.Persistence;
using BisiPro.Infrastructure.Repositories;
using BisiPro.Infrastructure.Storage;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.DependencyInjection;


namespace BisiPro.Infrastructure.DependencyInjection
{
    public static class InfrastructureServiceRegistration
    {
        public static IServiceCollection AddInfrastructure(
            this IServiceCollection services,
                 IConfiguration configuration
             )
        {
            services.AddDbContext<ApplicationDbContext>(options =>
            {
                options.UseSqlServer(
                    configuration.GetConnectionString("DefaultConnection"));
            });



            // Authentication Services
            services.AddScoped<IJwtTokenService, JwtTokenService>();
            services.AddScoped<IPasswordService, PasswordHasherService>();

            //User Services
            services.AddScoped<IUserRepository, UserRepository>();
            services.AddScoped<IRoleRepository, RoleRepository>();

            //Group Services
            services.AddScoped<IGroupRepository, GroupRepository>();

            //GroupMember Services
            services.AddScoped<IGroupMemberRepository,GroupMemberRepository>();

            //PasswordResetToken Services
            services.AddScoped<IPasswordResetTokenRepository, PasswordResetTokenRepository>();

            services.Configure<EmailSettings>(configuration.GetSection("EmailSettings"));
            services.AddScoped<IEmailService, EmailService>();

            //AdminDashboard Services
            services.AddScoped<IAdminDashboardRepository, AdminDashboardRepository>();

            services.AddScoped<IActivityLogRepository, ActivityLogRepository>();

            services.AddScoped<IExternalLoginRepository, ExternalLoginRepository>();

            services.AddScoped<IRefreshTokenRepository, RefreshTokenRepository>();
            services.AddScoped<IRefreshTokenService, RefreshTokenService>();

            services.Configure<GeminiOptions>(configuration.GetSection("AI:Gemini"));
            services.AddHttpClient<IAIChatService, GeminiAIChatService>();

            services.AddScoped<IGroupAgentRepository, GroupAgentRepository>();

            services.AddScoped<IGroupJoinRequestRepository ,GroupJoinRequestRepository>();

            services.AddScoped<IDashboardRepository, DashboardRepository>();

            services.AddScoped<IKycRepository, KycRepository>();
            services.AddSingleton<IKycFileStorage, KycFileStorage>();

            services.AddScoped<IAuctionRepository, AuctionRepository>();

            return services;
        }
    }
}
