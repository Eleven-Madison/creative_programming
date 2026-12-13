# CampusWatch wristband

CampusWatch receives navigation cues from Ableway over Bluetooth Low Energy (BLE). The display can show a turn before the wristband vibrates. During navigation, a short press of the lower-left **SW1** button replays the current cue.

| Cue | Vibration |
| --- | --- |
| Left turn | One long pulse |
| Right turn | Two short pulses |
| Arrival, route hazard, off-route alert, or U-turn | One short pulse |
| Navigation interrupted | Two long pulses, with the previous arrow cleared |

## Test with Ableway on Android

1. Install `Ableway-CampusWatch-v11.apk`, enable Bluetooth, and turn on the wristband. Its display should show **READY**.
2. In Ableway, expand the map toolbar and tap the wristband icon. Grant Bluetooth or Nearby Devices access when prompted. Once connected, tap **Test vibration**. You should feel one long pulse, a pause, and two short pulses. Tap the same icon while connected to repeat the test.
3. On campus, choose a route with a turn and tap **Start navigation**. Allow precise location access and keep Ableway in the foreground. Confirm that the turn arrow appears and the wristband vibrates once as you reach the turn. The app uses a 5 m turn threshold, so GPS accuracy and update timing affect when you feel the cue.
4. Tap **End navigation** and check that the wristband returns to **READY**. To test an interruption, start another route and turn Bluetooth off while navigating. The wristband should clear the previous arrow and vibrate twice with long pulses.

Use one phone per wristband during the demo. Close any BLE debugging app holding the connection before connecting in Ableway. The wristband connects directly to the phone over BLE. Wi-Fi is only needed when the phone uses a feature such as Node-RED sharing.

## Flash the firmware

The firmware targets an ESP32-S3 board with 16 MB flash and a GDEH0154D67 e-paper display. The sketch uses an active-high motor and an active-low SW1 button.

1. In Arduino IDE, install Espressif's `esp32` 3.x board package and the **GxEPD2** library with its **Adafruit GFX** dependency.
2. Open the sketch. Match the display driver, `MOTOR_ON`, and `BUTTON_DOWN` to the actual hardware, and retain the vendor's factory recovery instructions. [CampusWatch.ino](CampusWatch/CampusWatch.ino)
3. Select the vendor's board settings, or use **ESP32S3 Dev Module** with **16 MB** flash as a starting point. Connect the wristband with a USB data cable and select its serial port. Compile the sketch, follow the vendor's instructions for download mode, and upload.
4. Restart the wristband and check for **READY**.

## Test the firmware on its own

Use a BLE debugging app to connect to **CampusWatch** and send the following hexadecimal values using **Write with response**.

- Service UUID `f2371001-a829-4957-a138-08b177780212`
- Write characteristic UUID `f2371002-a829-4957-a138-08b177780212`

| Hex bytes | Expected result |
| --- | --- |
| `54 00 00` | While idle, play the left and right test patterns in sequence |
| `4E 02 00` | Show the left arrow |
| `4E 02 01` | Show the left arrow and vibrate once, long |
| `4E 03 01` | Show the right arrow and vibrate twice, short |
| `4E 06 01` | Show a route alert and vibrate once, short |
| `4E 07 01` | Show an off-route alert and vibrate once, short |
| `4E 05 01` | Show arrival and vibrate once, short |
| `4E 00 00` | End navigation and show **READY** |

Send a navigation cue, then press **SW1** to test replay. Disconnect during active navigation to test the pause alert. Keeping the BLE connection open without sending updates also triggers **NAV PAUSED** after about 8.5 seconds of active navigation. The prototype's BLE characteristic accepts writes without pairing authentication.

## Build for an iPhone

Testing CampusWatch on an iPhone requires a signed native build with the project's BLE module. Follow Expo's device build guide, install the build on a registered iPhone, and grant Bluetooth access. If using a development build, run `npx expo start --dev-client --lan` from the repository root. The same wristband demo steps apply once Ableway opens. [Expo development builds for iOS devices](https://docs.expo.dev/tutorial/eas/ios-development-build-for-devices/)
