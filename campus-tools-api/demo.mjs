import { createToolsClient } from './client.mjs';

const baseUrl = process.env.API_URL ?? 'http://127.0.0.1:3003';
const visitor = await createToolsClient({ baseUrl }).createVisitor();
const client = createToolsClient({ baseUrl, token: visitor.token });
const saved = await client.saveBookmark({ name: '[DEMO] 涵英楼示例收藏', placeId: 'demo-hanying', coordinate: [108.6505, 34.2575] });
await client.savePreferences({ markerSize: 'large', markerContrast: 'high', volume: 50 });
const report = await client.submitReport({
  name: '[DEMO] 工具栏上报测试', coordinate: [108.6505, 34.2575],
  types: ['tactile_path_blocked'], description: '测试数据，不代表现场存在障碍。',
  passability: { blind: 'blocked', wheelchair: 'unknown' },
});
console.log(JSON.stringify({
  visitorId: visitor.visitorId,
  bookmark: saved,
  preferences: await client.getPreferences(),
  report,
}, null, 2));
// Remove demo place/report records after showing them. Never print the bearer token.
await client.removeBookmark(saved.id);
await client.withdrawReport(report.id);
console.log('Demo passed. Demo bookmark/report removed; isolated demo visitor/preferences retained.');
