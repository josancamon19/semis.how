// Places on the globe. `dir` is the side of the dot its label sits on.
export const PLACES = {
  china: { lat: 36, lon: 103.5, name: 'China', note: 'Most rough silicon', dir: 'e' },
  burghausen: { lat: 48.17, lon: 12.83, name: 'Burghausen', note: 'Wacker', dir: 'w' },
  sprucepine: { lat: 35.92, lon: -82.07, name: 'Spruce Pine', note: 'Quartz for the pot', dir: 'e' },
  shirakawa: { lat: 37.12, lon: 140.21, name: 'Shirakawa', note: 'Shin-Etsu', dir: 'e' },
  imari: { lat: 33.27, lon: 129.88, name: 'Imari', note: 'SUMCO', dir: 'w' },
  hsinchu: { lat: 24.78, lon: 121.0, name: 'Hsinchu', note: 'TSMC', dir: 'w' },
  tucheng: { lat: 24.97, lon: 121.44, name: 'Tucheng', note: 'Foxconn', dir: 'e' },
  veldhoven: { lat: 51.42, lon: 5.4, name: 'Veldhoven', note: 'ASML', dir: 'n' },
  oberkochen: { lat: 48.78, lon: 10.1, name: 'Oberkochen', note: 'Zeiss mirrors', dir: 'e' },
  ditzingen: { lat: 48.83, lon: 9.07, name: 'Ditzingen', note: 'Trumpf laser', dir: 'w' },
  santaclara: { lat: 37.37, lon: -121.96, name: 'Santa Clara', note: 'Nvidia', dir: 'e' },
  icheon: { lat: 37.28, lon: 127.44, name: 'Icheon', note: 'SK hynix', dir: 'n' },
  kawasaki: { lat: 35.53, lon: 139.7, name: 'Kawasaki', note: 'Ajinomoto film', dir: 'e' },
  fukushima: { lat: 37.75, lon: 140.47, name: 'Fukushima', note: 'Nittobo glass cloth', dir: 'n' },
  ashburn: { lat: 39.04, lon: -77.49, name: 'Ashburn, Virginia', note: 'A data center', dir: 'e' },
};

// Routes show the usual direction of trade, not one particular shipment.
export const ARCS = [
  { id: 'si', from: 'china', to: 'burghausen' },
  { id: 'poly', from: 'burghausen', to: 'shirakawa' },
  { id: 'quartz', from: 'sprucepine', to: 'shirakawa' },
  { id: 'wafers', from: 'shirakawa', to: 'hsinchu' },
  { id: 'mirrors', from: 'oberkochen', to: 'veldhoven', lift: 0.035 },
  { id: 'laser', from: 'ditzingen', to: 'veldhoven', lift: 0.05 },
  { id: 'euv', from: 'veldhoven', to: 'hsinchu' },
  { id: 'file', from: 'santaclara', to: 'hsinchu', kind: 'data' },
  { id: 'hbm', from: 'icheon', to: 'hsinchu' },
  { id: 'film', from: 'kawasaki', to: 'hsinchu', lift: 0.07 },
  { id: 'cloth', from: 'fukushima', to: 'hsinchu', lift: 0.11 },
  { id: 'handoff', from: 'hsinchu', to: 'tucheng', lift: 0.0022 },
  { id: 'rack', from: 'tucheng', to: 'ashburn' },
];
