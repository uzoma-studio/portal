// Keep this catalog in sync with public/space-assets. Public files are served
// from /space-assets and cannot be enumerated by the browser at runtime.
export const portalImageCategories = [
  {
    id: 'environment',
    label: 'Environment',
    files: [
      'a-frame-cabin.png',
      'abandoned-lighthouse.png',
      'airport-control-tower.png',
      'beach-house-on-stilts.png',
      'beach-shack.png',
      'building.png',
      'chinese-garden-pavilion.png',
      'city-block-corner-building.png',
      'garden-summer-house.png',
      'glass-skyscraper-tower.png',
      'grass.png',
      'modern-house.png',
      'road-left.jpg',
      'road-right.png',
      'road-vertical.png',
      'sky.png',
    ],
  },
  {
    id: 'nature',
    label: 'Nature',
    files: [
      'blue-hydrangea-flower.png',
      'boxwood-hedge-section.png',
      'cloud.png',
      'flowering-hydrangea-shrub.png',
      'flowering-rose-bush.png',
      'green-bamboo-stalks.png',
      'green-fern-frond.png',
      'hedge.png',
      'japanese-maple-tree.png',
      'large-green-palm-leaf.png',
      'pampas-grass-plant.png',
      'park-bouquet.png',
      'park-path.png',
      'pink-azalea-bush.png',
    ],
  },
  {
    id: 'objects',
    label: 'Objects',
    files: [
      'bar.png',
      'beige-three-seat-sofa.png',
      'billboard.png',
      'black-metal-bookshelf.png',
      'cafe-bistro-table.png',
      'double-bed-with-headboard.png',
      'folding-wooden-chair.png',
      'glass-coffee-table.png',
      'leather-armchair.png',
      'marble-top-desk.png',
      'modern-floor-lamp.png',
      'oak-dining-table.png',
      'office-desk.png',
      'shelf.png',
      'sign-1d-shadow.png',
      'sign-1d.png',
      'sign-2d-shadow.png',
      'sign-2d.png',
      'wooden-bench.png',
      'wooden-sign-shadow.png',
      'wooden-sign.png',
      'wooden-table.png',
    ],
  },
];

export const getPortalImageName = (filename) => filename
  .replace(/\.[^.]+$/, '')
  .replace(/[-_]+/g, ' ')
  .replace(/\b\w/g, (letter) => letter.toUpperCase());
