using BisiPro.Application.Interfaces;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.Hosting;

namespace BisiPro.Infrastructure.Storage
{
    /// <summary>
    /// Keeps KYC images in a private folder on disk (App_Data/kyc by default,
    /// or the "KycStorage:Path" setting). The folder is not served by the API
    /// and is ignored by git.
    /// </summary>
    public class KycFileStorage : IKycFileStorage
    {
        private readonly string _folder;

        public KycFileStorage(
            IConfiguration configuration,
            IHostEnvironment environment)
        {
            var path = configuration["KycStorage:Path"];

            if (string.IsNullOrWhiteSpace(path))
            {
                path = Path.Combine("App_Data", "kyc");
            }

            // An absolute path is used as it is
            _folder = Path.Combine(environment.ContentRootPath, path);
        }

        public async Task<string> SaveAsync(
            byte[] content,
            string extension,
            CancellationToken cancellationToken)
        {
            Directory.CreateDirectory(_folder);

            var storedFileName = $"{Guid.NewGuid():N}{extension}";
            var fullPath = GetFullPath(storedFileName);

            try
            {
                await File.WriteAllBytesAsync(
                    fullPath,
                    content,
                    cancellationToken);
            }
            catch
            {
                File.Delete(fullPath);
                throw;
            }

            return storedFileName;
        }

        public Stream? OpenRead(string storedFileName)
        {
            var fullPath = GetFullPath(storedFileName);

            return File.Exists(fullPath)
                ? File.OpenRead(fullPath)
                : null;
        }

        public void Delete(string storedFileName)
        {
            var fullPath = GetFullPath(storedFileName);

            if (File.Exists(fullPath))
            {
                File.Delete(fullPath);
            }
        }

        private string GetFullPath(string storedFileName)
        {
            // GetFileName drops any folder part, so a path can't escape _folder
            return Path.Combine(
                _folder,
                Path.GetFileName(storedFileName));
        }
    }
}
