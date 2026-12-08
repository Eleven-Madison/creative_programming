const { transform } = require('@expo/metro-config/babel-transformer');

exports.transform = ({ filename, src, options, ...rest }) => {
  if (filename.endsWith('.geojson')) {
    const data = JSON.parse(src);
    return transform({
      ...rest,
      filename,
      options,
      src: `module.exports = ${JSON.stringify(data)};`,
    });
  }

  return transform({ filename, src, options, ...rest });
};
