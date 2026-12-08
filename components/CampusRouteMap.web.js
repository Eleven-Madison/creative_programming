import { StyleSheet } from 'react-native';
import GeoJsonMap from './GeoJsonMap.web';

const geojson = require('../data/milan_building_area_v2.geojson');

export default function CampusRouteMap({ points, controlsHeight = 0, onBackgroundPress }) {
  return (
    <GeoJsonMap
      geojson={geojson}
      style={StyleSheet.absoluteFillObject}
      label="Campus route map"
      isRouteMap
      routePoints={points}
      topInset={controlsHeight}
      onBackgroundPress={onBackgroundPress}
    />
  );
}
