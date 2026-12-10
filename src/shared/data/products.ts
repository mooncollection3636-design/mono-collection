import type { Product } from '../types/product'

// Starting catalogue: ten pieces in each section. In Firebase mode the admin
// uploads these with "Load the starting products"; in demo mode the browser
// keeps its own copy (see store/shopStore.ts), so edits made in the admin win.
export const seedProducts: Product[] = [
  {
    id: 'p1',
    name: 'Saffron Garden — 3pc',
    category: 'Unstitched',
    price: 23500,
    stock: 3,
    salePrice: null,
    image:
      'https://images.unsplash.com/photo-1598033129183-c4f50c736f10?auto=format&fit=crop&w=1000&q=85',
    note: 'Hand-printed cotton',
    visible: true,
  },
  {
    id: 'p2',
    name: 'The Sunday Set',
    category: 'Stitched',
    price: 35800,
    stock: 7,
    salePrice: null,
    image:
      'https://images.unsplash.com/photo-1594633312681-425c7b97ccd1?auto=format&fit=crop&w=1000&q=85',
    note: 'Made for slow mornings',
    visible: true,
  },
  {
    id: 'p3',
    name: 'Dewdrop Hoops',
    category: 'Jewellery',
    price: 12900,
    stock: 2,
    salePrice: null,
    image:
      'https://images.unsplash.com/photo-1535632066927-ab7c9ab60908?auto=format&fit=crop&w=1000&q=85',
    note: 'Hand-finished brass',
    visible: true,
  },
  {
    id: 'p4',
    name: 'Everyday Tote',
    category: 'Home accessories',
    price: 10600,
    stock: 5,
    salePrice: 8900,
    image:
      'https://images.unsplash.com/photo-1590874103328-eac38a683ce7?auto=format&fit=crop&w=1000&q=85',
    note: 'Woven by hand',
    visible: true,
  },
  {
    id: 'p5',
    name: 'Wildflower Edit — 2pc',
    category: 'Unstitched',
    price: 20200,
    stock: 12,
    salePrice: null,
    image:
      'https://images.unsplash.com/photo-1600210492486-724fe5c67fb0?auto=format&fit=crop&w=1000&q=85',
    note: 'A little colour, a lot of care',
    visible: true,
  },
  {
    id: 'p6',
    name: 'Solstice Pendant',
    category: 'Jewellery',
    price: 16200,
    stock: 4,
    salePrice: null,
    image:
      'https://images.unsplash.com/photo-1611652022419-a9419f74343d?auto=format&fit=crop&w=1000&q=85',
    note: 'Cast in recycled brass',
    visible: true,
  },
  {
    id: 'p7',
    name: 'Sunday Table Linen',
    category: 'Home accessories',
    price: 14600,
    stock: 1,
    salePrice: null,
    image:
      'https://images.unsplash.com/photo-1600210491369-e753d80a41f3?auto=format&fit=crop&w=1000&q=85',
    note: 'Soft, natural linen',
    visible: true,
  },
  {
    id: 'p8',
    name: 'Meadow Co-ord',
    category: 'Stitched',
    price: 31400,
    stock: 9,
    salePrice: null,
    image:
      'https://images.unsplash.com/photo-1485230895905-ec40ba36b9bc?auto=format&fit=crop&w=1000&q=85',
    note: 'Cut and sewn in small batches',
    visible: true,
  },
]

// Builds a photo link from an Unsplash photo id, sized for product cards.
const photo = (id: string) =>
  `https://images.unsplash.com/photo-${id}?auto=format&fit=crop&w=1000&q=85`

type Demo = Omit<Product, 'id' | 'image' | 'images' | 'visible' | 'salePrice'> & {
  photos: string[]
  salePrice?: number
}

// More demo pieces, so every section has ten. Photos are free to use, from
// Unsplash.
const morePieces: Demo[] = [
  // ---------- Unstitched ----------
  { name: 'Paisley Ember — 3pc', category: 'Unstitched', price: 18900, stock: 8, note: 'Block-printed paisley lawn', photos: ['1783763624907-b9974ce1dbe3', '1783764245498-31991c8a6cae'] },
  { name: 'Rosebud Lawn — 3pc', category: 'Unstitched', price: 16500, stock: 11, salePrice: 13900, note: 'Tiny red rosebuds on soft lawn', photos: ['1783763625102-866d02c4dfb4', '1707398255170-60c2b483a6fa'] },
  { name: 'Indigo Geometry — 2pc', category: 'Unstitched', price: 14200, stock: 6, note: 'Hand-blocked geometric cotton', photos: ['1783762774159-b0c266382e2f', '1640746942093-cec8e647596d'] },
  { name: 'Ivory Silk Dupatta Set', category: 'Unstitched', price: 27500, stock: 3, note: 'Raw silk with a fluid dupatta', photos: ['1606259458027-54d2a728b6ab', '1606259457945-67dc66271ee6'] },
  { name: 'Blush Chiffon — 3pc', category: 'Unstitched', price: 21800, stock: 5, note: 'Airy chiffon in rose pink', photos: ['1617055407123-3d7130c1f940', '1620763050148-af058ab2fff0'] },
  { name: 'Thread Bloom — Embroidered 3pc', category: 'Unstitched', price: 29900, stock: 2, note: 'Hand-embroidered linen', photos: ['1791598639280-8bdfc18b8dca', '1720982892402-5380e855320c'] },
  { name: 'Fan Print Cambric — 2pc', category: 'Unstitched', price: 12800, stock: 14, note: 'Crisp cambric, made for summer', photos: ['1783763625188-a27fa4323868', '1651509245753-d2f551efd1b7'] },
  { name: 'Classic White Khaddar', category: 'Unstitched', price: 15600, stock: 9, note: 'Warm, hand-loomed khaddar', photos: ['1534639077088-d702bcf685e7', '1588610992315-5654831ceebd', '1594734415578-00fc9540929b'] },

  // ---------- Stitched ----------
  { name: 'Crimson Thread Kurta', category: 'Stitched', price: 24500, stock: 6, note: 'Red kurta with fine embroidery', photos: ['1759840278276-fe8d58873dc3', '1759840278361-f1adc75529a1'] },
  { name: 'Ruby Garden Suit — 3pc', category: 'Stitched', price: 32800, stock: 4, note: 'Floral print, ready to wear', photos: ['1768289222423-4984f638c542', '1768289223082-1ead6e5ad5e4'] },
  { name: 'Navy Bloom Kurta Set', category: 'Stitched', price: 22900, stock: 10, salePrice: 18900, note: 'Navy florals with straight pants', photos: ['1766994063823-ed214f883548', '1767077280564-6521b1487d83'] },
  { name: 'Weekend Print Co-ord', category: 'Stitched', price: 19800, stock: 7, note: 'Easy tunic and pants', photos: ['1768478701635-3cbf03c25abe', '1768478701560-671e7b391c94', '1768478701573-de624e2fc631'] },
  { name: 'Rose Petal Kurta', category: 'Stitched', price: 17400, stock: 12, note: 'Soft pink floral cotton', photos: ['1767077280662-d2736d15f2e8', '1767077280567-353b935d4136'] },
  { name: 'Festive Red & Gold', category: 'Stitched', price: 45900, stock: 2, note: 'For weddings and Eid', photos: ['1773097259050-ca025f361e44', '1759840279499-f9de9764b2cf'] },
  { name: 'Maroon Bell-Sleeve Frock', category: 'Stitched', price: 28600, stock: 5, note: 'Flowing frock with bell sleeves', photos: ['1763559046515-1b98e82bc6d4', '1708534246055-d7b149acb731'] },
  { name: 'Mehndi Embroidered Set', category: 'Stitched', price: 38500, stock: 3, note: 'Hand-embroidered, made to order', photos: ['1765529374855-7353c3c47fc6', '1765529374927-052599af9c82'] },

  // ---------- Jewellery ----------
  { name: 'Golden Shell Studs', category: 'Jewellery', price: 6900, stock: 15, note: 'Little shells in gold tone', photos: ['1778182553300-7593326ca29d', '1787520309842-6a8e4b7cdd7f'] },
  { name: 'Twisted Gold Hoops', category: 'Jewellery', price: 9800, stock: 9, salePrice: 7900, note: 'Light enough for every day', photos: ['1617038220319-276d3cfab638', '1777999745582-781ebbd8c7b9'] },
  { name: 'Pearl Drop Earrings', category: 'Jewellery', price: 11400, stock: 6, note: 'Freshwater pearls, silver hooks', photos: ['1590166223826-12dee1677420', '1652766540048-de0a878a3266'] },
  { name: 'Oval Locket Necklace', category: 'Jewellery', price: 14800, stock: 4, note: 'A locket for someone you love', photos: ['1783541507490-edb026e2a961', '1773929345739-94db8a4ccd0c'] },
  { name: 'Layered Gold Chains', category: 'Jewellery', price: 13200, stock: 7, note: 'Three fine chains, worn together', photos: ['1780565336527-34922b59aa57', '1771734065116-61e16b353ded'] },
  { name: 'Stacked Bangles Set', category: 'Jewellery', price: 8600, stock: 20, note: 'Mix-and-match set of six', photos: ['1723144290967-b9a692207d04', '1723144290281-de6d80a79028'] },
  { name: 'Purple Jhumkas', category: 'Jewellery', price: 7400, stock: 8, note: 'Hand-painted jhumka earrings', photos: ['1791311470258-12dbddb5bcba', '1778148046574-c1509f5a40d4'] },
  { name: 'Turquoise Silver Set', category: 'Jewellery', price: 18900, stock: 2, note: 'Silver with turquoise and pearl', photos: ['1767971958465-16d986fad8df', '1714733831162-0a6e849141be'] },

  // ---------- Home accessories ----------
  { name: 'Terracotta Vase Trio', category: 'Home accessories', price: 12400, stock: 5, note: 'Three hand-thrown clay vases', photos: ['1631125915902-d8abe9225ff2', '1631125915973-e0d155a14e4e'] },
  { name: 'Studio Ceramic Vase', category: 'Home accessories', price: 8900, stock: 8, note: 'Matte white, glazed inside', photos: ['1612196808214-b8e1d6145a8c', '1643569556871-91ec60671ed7'] },
  { name: 'Ruffle Bud Vase', category: 'Home accessories', price: 5400, stock: 12, note: 'A small vase for single stems', photos: ['1784901390605-b50174168c40'] },
  { name: 'Linen Throw Cushion', category: 'Home accessories', price: 6800, stock: 10, salePrice: 5600, note: 'Washed linen, feather-filled', photos: ['1629949009765-40fc74c9ec21', '1629949008265-af1bcaf59786', '1629949008790-ca50382f7f98'] },
  { name: 'Cloud Cushion Cover', category: 'Home accessories', price: 4900, stock: 16, note: 'Textured cotton cover', photos: ['1611489704434-2612dc89c992', '1611490135455-3a02bb9eb653'] },
  { name: 'Amber Jar Candle', category: 'Home accessories', price: 4200, stock: 18, note: 'Soy wax, sandalwood and rose', photos: ['1612293905607-b003de9e54fb', '1572726729207-a78d6feb18d7'] },
  { name: 'Pillar Candle Set', category: 'Home accessories', price: 5600, stock: 9, note: 'Three unscented pillars', photos: ['1613068431228-8cb6a1e92573', '1603905179139-db12ab535ca9'] },
  { name: 'Handwoven Basket', category: 'Home accessories', price: 7800, stock: 6, note: 'Woven by hand from natural fibre', photos: ['1601330862030-1e08c703ac04', '1626037235530-fe56de7d6459', '1768902406144-a348c559c73c'] },
]

seedProducts.push(
  ...morePieces.map(({ photos, salePrice, ...piece }, index): Product => {
    const images = photos.map(photo)
    return {
      ...piece,
      id: `d${String(index + 1).padStart(2, '0')}`,
      salePrice: salePrice ?? null,
      image: images[0],
      images,
      visible: true,
    }
  }),
)

export const heroImage =
  'https://images.unsplash.com/photo-1617038220319-276d3cfab638?auto=format&fit=crop&w=1800&q=90'
