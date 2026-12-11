import { StyleSheet } from 'react-native';
import GeoJsonMap from './GeoJsonMap.web';

const geojson = require('../data/milan_building_area_v2.geojson');

export default function CampusRouteMap({ points, controlsHeight = 0, onBackgroundPress, followLocation = false, isHome = false, onCenterCoordinateChange }) {
  return (
    <GeoJsonMap
      geojson={geojson}
      style={StyleSheet.absoluteFill}
      label="Campus route map"
      isRouteMap={!isHome}
      onCenterCoordinateChange={onCenterCoordinateChange}
      followLocation={followLocation}
      routePoints={points}
      topInset={controlsHeight}
      onBackgroundPress={onBackgroundPress}
    />
  );
}
