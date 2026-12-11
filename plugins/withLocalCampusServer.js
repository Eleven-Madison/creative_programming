const { withAndroidManifest, withInfoPlist } = require('expo/config-plugins');

module.exports = function withLocalCampusServer(config) {
  config = withAndroidManifest(config, result => {
    result.modResults.manifest.application[0].$['android:usesCleartextTraffic'] = 'true';
    return result;
  });
  return withInfoPlist(config, result => {
    result.modResults.NSLocalNetworkUsageDescription = 'Connect to your campus data server on the same Wi-Fi.';
    result.modResults.NSAppTransportSecurity = {
      ...result.modResults.NSAppTransportSecurity, NSAllowsLocalNetworking: true,
    };
    return result;
  });
};
