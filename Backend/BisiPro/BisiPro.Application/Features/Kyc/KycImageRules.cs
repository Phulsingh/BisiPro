namespace BisiPro.Application.Features.Kyc
{
    /// <summary>Rules for the uploaded KYC image.</summary>
    public static class KycImageRules
    {
        public const int MaxSizeInBytes = 5 * 1024 * 1024;

        public const string TooLargeMessage =
            "The image must be 5 MB or smaller.";

        private static readonly byte[] JpegSignature =
            [0xFF, 0xD8, 0xFF];

        private static readonly byte[] PngSignature =
            [0x89, 0x50, 0x4E, 0x47, 0x0D, 0x0A, 0x1A, 0x0A];

        /// <summary>
        /// Detects the type from the file's own bytes. The file name and the
        /// content type sent by the browser can be faked, so they are ignored.
        /// </summary>
        public static bool TryDetectType(
            byte[] content,
            out string contentType,
            out string extension)
        {
            if (content.AsSpan().StartsWith(JpegSignature))
            {
                contentType = "image/jpeg";
                extension = ".jpg";
                return true;
            }

            if (content.AsSpan().StartsWith(PngSignature))
            {
                contentType = "image/png";
                extension = ".png";
                return true;
            }

            contentType = string.Empty;
            extension = string.Empty;
            return false;
        }
    }
}
