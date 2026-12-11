# Ableway

Creative Programming · Group 8

Ableway is an accessibility navigation prototype for the Innovation Harbour campus at Xi'an Jiaotong University. It combines an interactive campus map, field observations of barriers and entrances, and on-device route planning. During navigation, the phone can speak directions and send turn cues to the CampusWatch wristband over Bluetooth.

## Try the Android app

Install the separately supplied `Ableway-CampusWatch-v11.apk` on an Android phone. Open Ableway and grant precise location access to show your position and test live guidance on campus. The bundled map and surveyed points are available offline.

1. **Map and route.** Pan or zoom the map, tap a surveyed marker to open its details, and search for a campus destination. For an off-campus route preview, choose two locations on the campus map. On campus, tap **Start navigation** and walk the route to test live guidance.
2. **Wristband.** Turn on CampusWatch, open the map toolbar, and tap the wristband icon. Allow Bluetooth access when prompted. Tap **Test vibration** to feel the left-turn pattern (one long vibration) and the right-turn pattern (two short vibrations). [CampusWatch setup and testing](watch-navigation/README.md)
3. **Shared markers and comments.** Run the Node-RED flows and connect two phones to the same server from **Settings → Campus data**. Share a marker or comment from one phone, then view it on the other. [Node-RED setup and testing](node-red/README.md)

## Run the web preview from source

With Node.js and npm installed, run these commands from the repository root.

```sh
npm ci
npm run web
```

Open the URL printed in the terminal to explore the map and interface. Use the Android app to test the wristband and live campus navigation.

Map data © OpenStreetMap contributors, available under the Open Database License (ODbL). [OpenStreetMap attribution and licence](https://www.openstreetmap.org/copyright)
