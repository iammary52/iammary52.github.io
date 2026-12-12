// OpenMapTiles schema. Keep route overlays above extrusions and labels.
function layer(id, sourceLayer, type, paint, extra) {
  return { id, source: 'city', 'source-layer': sourceLayer, type, paint, ...extra };
}
const zoom = (...stops) => ['interpolate', ['linear'], ['zoom'], ...stops];
const classes = (...values) => ['in', 'class', ...values];
const road = (id, filter, width, color, minzoom = 8) => layer(id, 'transportation', 'line',
  {'line-color': color, 'line-width': width}, {filter, minzoom, layout: {'line-join': 'round'}});
function label(id, source, minzoom, size, color, along = false) {
  return layer(id, source, 'symbol', {
    'text-color': color, 'text-halo-width': 1.5, 'text-halo-color': 'rgba(255,255,255,.88)'
  }, {minzoom, layout: {
    'symbol-placement': along ? 'line' : 'point',
    'text-font': ['Noto Sans Regular'], 'text-field': ['coalesce',['get','name:en'],['get','name']],
    'text-size': size, 'text-max-width': 9, 'text-letter-spacing': .035
  }});
}
const mainRoads = classes('primary','secondary','tertiary','trunk','motorway');
const route = {type: 'FeatureCollection', features: []};
export const style = {
  version: 8, glyphs: 'https://tiles.openfreemap.org/fonts/{fontstack}/{range}.pbf',
  sources: {city: {type: 'vector', url: 'https://tiles.openfreemap.org/planet'},
    stops: {type: 'geojson', data: route}},
  light: {anchor:'viewport', position:[1.5, 205, 36], intensity:.48},
  layers: [
    {id:'land', type:'background', paint:{'background-color':'#f2f0ea'}},
    layer('trees','landcover','fill',{'fill-color':'#b7ddc0'}, {filter:classes('wood','grass','farmland')}),
    layer('parks','landuse','fill',{'fill-color':'#bce3c7'}, {filter:classes('park','garden','grass','cemetery','recreation_ground','village_green')}),
    layer('reserve','park','fill',{'fill-color':'#96d4ad','fill-opacity':.5}),
    layer('water','water','fill',{'fill-color':'#99d9e9'}),
    layer('streams','waterway','line',{'line-color':'#99d9e9','line-width':2}),
    road('rail', classes('rail','transit'), zoom(10,.6,16,3),'#bbc5c9',10),
    road('street', classes('minor','service','path','pier','pedestrian'),zoom(12,.7,16,5,19,23),'#ffffff',12),
    road('road-edge', mainRoads, zoom(9,1,13,3.6,17,16),'#d7d7d1'),
    road('road', mainRoads, zoom(9,.6,13,2.5,17,14),'#fffefa'),
    layer('footprints','building','fill',{'fill-color':'#dcdedb','fill-outline-color':'#cbd4d5'},{minzoom:13}),
    layer('skyline','building','fill-extrusion',{
      'fill-extrusion-color': ['interpolate',['linear'],['coalesce',['get','render_height'],0],0,'#fffaf1',50,'#f4faff',190,'#c9e1ee'],
      'fill-extrusion-base': ['get','render_min_height'],
      'fill-extrusion-height': ['get','render_height'],
      'fill-extrusion-opacity': .88
    }, {minzoom:14,filter:['all',['!has','hide_3d'],['has','render_height']]}),
    label('district','place',8,zoom(10,11,15,15),'#4f6979'),
    label('street-label','transportation_name',14,zoom(14,10,17,13),'#627683',true),
    label('bay','water_name',11,13,'#207795'),
    {id:'path-outline',type:'line',source:'stops',paint:{'line-color':'#ffffff','line-opacity':.84,'line-width':6}},
    {id:'path',type:'line',source:'stops',paint:{'line-color':'#0866a5','line-width':3.5,'line-dasharray':[2,1.3]}}
  ]
};
