import type { Category } from '../../shared/types/product'

export type Collection = {
  category: Category
  description: string
  image: string
}

export const collections: Collection[] = [
  {
    category: 'Unstitched',
    description: 'Beautiful fabrics, ready for your own story.',
    image:
      'https://images.unsplash.com/photo-1598033129183-c4f50c736f10?auto=format&fit=crop&w=1800&q=85',
  },
  {
    category: 'Stitched',
    description: 'Easy-to-love pieces, thoughtfully cut and made.',
    image:
      'https://images.unsplash.com/photo-1594633312681-425c7b97ccd1?auto=format&fit=crop&w=1800&q=85',
  },
  {
    category: 'Jewellery',
    description: 'Small, handmade details to treasure.',
    image:
      'https://images.unsplash.com/photo-1535632066927-ab7c9ab60908?auto=format&fit=crop&w=1800&q=85',
  },
  {
    category: 'Home accessories',
    description: 'Little touches to make a place feel like yours.',
    image:
      'https://images.unsplash.com/photo-1600210492486-724fe5c67fb0?auto=format&fit=crop&w=1800&q=85',
  },
]

export const categories = collections.map(({ category }) => category)
