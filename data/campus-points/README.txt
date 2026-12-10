创新港实拍点位交接包
解压后读取 campus-points.json。共 25 个点位，附 51 张原始照片。photos 内各路径相对于本包根目录，需由前端转换为可加载的资源。approach 是全景，detail 是细节，null 表示对应照片缺失。all 保存该点全部照片。
mapCoordinate 为十进制度 [经度, 纬度]，originalCoordinate 保留表格写法。outside_map 按前端同学提供的新版底图范围判定。M001、M002 原坐标相同且在范围外，overlapGroup 用于将来显示时分开标记，资料坐标未挪动。H001 也超出该新版范围。
R003 与 H007 各拆成两个点，组内复用照片。坐标按原表列出的顺序配对，H007 依原表入口顺序命名。
R005 只保留 R005_detail.jpg 盲道照；原文件夹其余 3 张归 R006，保留原文件名。
H006 合并第 18、28 页。盲道按被占用记录，盲人能否绕过仍待核实，门方位待核实。
kind 区分障碍、无障碍入口和关闭入口。types 对应此前工具栏接口的 9 类标识，素材文件映射由前端确定。
passability 按 wheelchair、heavy_load、cycling、blind 区分四类人群，值为 passable、difficult、blocked、unknown。
