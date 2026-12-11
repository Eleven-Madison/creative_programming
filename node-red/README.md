# Ableway Node-RED setup

The Android v11 app can use a Node-RED server to load 25 surveyed campus points, share new markers, and exchange comments across phones. The map, surveyed points and their field photos are bundled with the app for offline use.

## Start the server and import the flows

1. Install Node-RED on the computer that will host the demo. If this is a fresh installation, run `node-red` once to create the settings file, then press Ctrl+C to stop it. [Node-RED installation guide](https://nodered.org/docs/getting-started/local)
2. Open the Node-RED settings file, usually `~/.node-red/settings.js` on macOS and Linux. Add the following `contextStorage` configuration. If one already exists, add the `ablewayCommunity` entry to it. This store lets comments and markers persist across server restarts.

   ```js
   contextStorage: {
     default: { module: 'memory' },
     ablewayCommunity: { module: 'localfilesystem', config: { flushInterval: 1 } },
   },
   ```

3. Start Node-RED with `node-red`, or restart it to load the updated settings. Keep the server running. Open the editor on the host computer at <http://127.0.0.1:1880>.
4. In the editor, choose **Menu → Import** and select each JSON file in turn. The editor opens the **Ableway · Campus data** and **Ableway · Community** tabs. Click **Deploy** after importing them.

   - **Ableway · Campus data** serves the 25 surveyed campus points at `GET /ableway/barriers`. [Import file](ableway-barriers.flow.json)
   - **Ableway · Community** reads and saves shared markers and comments at `GET /ableway/community` and `POST /ableway/community`. [Import file](ableway-community.flow.json)

5. On the host computer, open the two URLs below. Both should return JSON. Early in a new demo, the community response contains empty `markers` and `reviews` lists.

   - <http://127.0.0.1:1880/ableway/barriers>
   - <http://127.0.0.1:1880/ableway/community>

## Connect two phones and test sharing

1. Connect the host computer and both phones to the same Wi-Fi network or hotspot. Find the host computer's current local IPv4 address. On macOS, open **System Settings → Wi-Fi → Details → TCP/IP**.
2. On a phone, open `http://<host-ip>:1880/ableway/community` in a browser, replacing `<host-ip>` with the computer's address. If it works on the host but times out on the phone, try a shared hotspot and check the host's address again.
3. In Ableway v11 on each phone, open **Settings → Campus data**, enter `http://<host-ip>:1880`, and tap **Connect / refresh**. Use the address and port alone. Confirm that the app displays **Loaded 25 campus points from the server** and **Sharing comments and markers with people on this server**.
4. On one phone, open a surveyed point and tap **Share comment**, or place a pin and tap **Share marker**. Allow several seconds for the second phone to refresh, then open the same point or look for the new marker on the map.

Shared markers include the name, type, description, and coordinates. Shared comments include the text and the author's display name. Added photos and previously saved personal records stay on the original phone. Use **Use offline data** in the app settings to clear the server address and return to the bundled data.

## Update a surveyed point

In the **Ableway · Campus data** tab, open the **Campus points (25)** function. Edit the `description` for point `H004`, then click **Done → Deploy**. In Ableway, tap **Connect / refresh** and reopen the point to see the new description. Restore the original description and deploy again when finished. A route already in progress keeps its current plan.

After editing the source data, regenerate the corresponding flow export with `node node-red/generate-flow.mjs` or `node node-red/generate-community-flow.mjs`. These commands overwrite the corresponding JSON exports, so save any editor changes you want to keep first.
