// Public assets keep fixed names (not hashed), so cache for a day and refresh in the background after that.
const cache = [{ key: 'Cache-Control', value: 'public, max-age=86400, stale-while-revalidate=604800' }];

export default {
  // Always send the title inside <head>, not streamed later: link previews (Zalo, Messenger…) don't run JavaScript.
  htmlLimitedBots: /.*/,
  async headers() {
    return ['bg', 'icons', 'models', 'music', 'ornaments', 'scenes', 'toppers', 'trees'].map((dir) => ({ source: `/${dir}/:path*`, headers: cache }));
  },
};
