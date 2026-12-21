// @ts-check

/** @type {import("next").NextConfig} */
const nextConfig = {
  /* config options here */
  cacheComponents: true,
  partialPrefetching: true,
  trailingSlash: true,
  async redirects() {
    return [
      { source: "/about", destination: "/about-us/", permanent: true },
      { source: "/appointments", destination: "/contact-us/", permanent: true },
      { source: "/conditions", destination: "/treatments/", permanent: true },
      { source: "/home", destination: "/", permanent: true },
      {
        source: "/neuro-infections-treatment-2",
        destination: "/back-pain-treatment/",
        permanent: true,
      },
    ];
  },
  experimental: {
    serverActions: {
      bodySizeLimit: "6mb",
    },
  },
};

export default nextConfig;
