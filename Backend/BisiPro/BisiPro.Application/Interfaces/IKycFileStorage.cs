namespace BisiPro.Application.Interfaces
{
    /// <summary>
    /// Stores KYC images privately. They are identity documents, so they must
    /// never be placed where the web server can serve them directly.
    /// </summary>
    public interface IKycFileStorage
    {
        /// <returns>The generated file name to keep in the database.</returns>
        Task<string> SaveAsync(
            byte[] content,
            string extension,
            CancellationToken cancellationToken);

        /// <returns>The file, or null when it no longer exists.</returns>
        Stream? OpenRead(string storedFileName);

        void Delete(string storedFileName);
    }
}
