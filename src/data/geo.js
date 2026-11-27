// Places on the globe. `dir` is the side of the dot its label sits on.
export const PLACES = {
  china: { lat: 36, lon: 103.5, name: 'China', note: 'Most rough silicon', dir: 'e' },
  // Wacker smelts a quarter to a third of its own rough silicon here and ships it to Germany
  holla: { lat: 63.29, lon: 9.09, name: 'Holla', note: 'Wacker’s own smelter', dir: 'w' },
  burghausen: { lat: 48.17, lon: 12.83, name: 'Burghausen', note: 'Wacker', dir: 'w' },
  sprucepine: { lat: 35.92, lon: -82.07, name: 'Spruce Pine', note: 'Quartz for the pot', dir: 'e' },
  shirakawa: { lat: 37.12, lon: 140.21, name: 'Shirakawa', note: 'Shin-Etsu', dir: 'e' },
  imari: { lat: 33.27, lon: 129.88, name: 'Imari', note: 'SUMCO', dir: 'w' },
  // TSMC's leading-edge fab (Fab 18) and its largest packaging plant are both in Tainan
  tsmc: { lat: 23.11, lon: 120.27, name: 'Tainan', note: 'TSMC', dir: 'w' },
  tongluo: { lat: 24.47, lon: 120.77, name: 'Tongluo', note: 'Testing', dir: 'w' },
  taoyuan: { lat: 25.06, lon: 121.28, name: 'Taoyuan', note: 'Foxconn', dir: 'e' },
  guadalajara: { lat: 20.52, lon: -103.18, name: 'Guadalajara', note: 'Foxconn finishes racks', dir: 'w' },
  veldhoven: { lat: 51.42, lon: 5.4, name: 'Veldhoven', note: 'ASML', dir: 'n' },
  oberkochen: { lat: 48.78, lon: 10.1, name: 'Oberkochen', note: 'Zeiss mirrors', dir: 'e' },
  ditzingen: { lat: 48.83, lon: 9.07, name: 'Ditzingen', note: 'Trumpf laser', dir: 'w' },
  santaclara: { lat: 37.37, lon: -121.96, name: 'Santa Clara', note: 'Nvidia', dir: 'e' },
  icheon: { lat: 37.28, lon: 127.44, name: 'Icheon', note: 'SK hynix', dir: 'n' },
  kawasaki: { lat: 35.53, lon: 139.7, name: 'Kawasaki', note: 'Ajinomoto film', dir: 'e' },
  fukushima: { lat: 37.75, lon: 140.47, name: 'Fukushima', note: 'Nittobo glass cloth', dir: 'n' },
  // the Stargate campus that Crusoe built and Oracle runs for OpenAI
  abilene: { lat: 32.5, lon: -99.78, name: 'Abilene, Texas', note: 'Stargate campus', dir: 'e' },
};

// Routes show the usual direction of trade, not one particular shipment.
export const ARCS = [
  { id: 'si', from: 'holla', to: 'burghausen', lift: 0.035 },
  { id: 'poly', from: 'burghausen', to: 'shirakawa' },
  { id: 'quartz', from: 'sprucepine', to: 'shirakawa' },
  { id: 'wafers', from: 'shirakawa', to: 'tsmc' },
  { id: 'mirrors', from: 'oberkochen', to: 'veldhoven', lift: 0.035 },
  { id: 'laser', from: 'ditzingen', to: 'veldhoven', lift: 0.05 },
  { id: 'euv', from: 'veldhoven', to: 'tsmc' },
  { id: 'file', from: 'santaclara', to: 'tsmc', kind: 'data' },
  { id: 'hbm', from: 'icheon', to: 'tsmc' },
  { id: 'film', from: 'kawasaki', to: 'tsmc', lift: 0.07 },
  { id: 'cloth', from: 'fukushima', to: 'tsmc', lift: 0.11 },
  { id: 'totest', from: 'tsmc', to: 'tongluo', lift: 0.004 },
  { id: 'toboards', from: 'tongluo', to: 'taoyuan', lift: 0.003 },
  { id: 'rack', from: 'taoyuan', to: 'abilene' },
  { id: 'mex', from: 'taoyuan', to: 'guadalajara' },
  { id: 'mexus', from: 'guadalajara', to: 'abilene', lift: 0.03 },
];
