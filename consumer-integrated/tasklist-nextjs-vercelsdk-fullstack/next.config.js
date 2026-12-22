/** @type {import('next').NextConfig} */
const nextConfig = {
  env: {
    NEXT_PUBLIC_STYTCH_DOMAIN: process.env.STYTCH_DOMAIN,
  },
};

module.exports = nextConfig;
