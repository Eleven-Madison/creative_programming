# Barrier Data Contract

Tap a marker on Home to see the barrier name, condition, and description.

| field | type | example |
| --- | --- | --- |
| `id` | string | `"library-east-entrance"` |
| `name` | string | `"Library East Entrance"` |
| `condition` | string | `"Steps at the entrance"` |
| `description` | string | `"The east entrance to the library has three steps from the footpath to the doorway."` |

Use these field names and types in the Node-RED JSON.
`previewPosition` is used by the mock only. Its `x` and `y` are percentages within the marker area.
