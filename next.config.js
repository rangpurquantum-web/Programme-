/** @type {import('next').NextConfig} */
module.exports = {
  async headers() {
    // fonts are also used inside sandboxed custom-code tags, which need CORS
    return [{ source: '/fonts/:path*', headers: [{ key: 'Access-Control-Allow-Origin', value: '*' }] }];
  },
};
