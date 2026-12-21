/** @type {import('next').NextConfig} */
module.exports = {
  // the offline PC version is built with NEXT_OUTPUT=standalone
  output: process.env.NEXT_OUTPUT === 'standalone' ? 'standalone' : undefined,
  async headers() {
    // fonts are also used inside sandboxed custom-code tags, which need CORS
    return [{ source: '/fonts/:path*', headers: [{ key: 'Access-Control-Allow-Origin', value: '*' }] }];
  },
};
