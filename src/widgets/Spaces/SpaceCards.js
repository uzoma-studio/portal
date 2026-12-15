import Link from 'next/link'

const getCoverImageUrl = space =>
  space.coverImageUrl
  || space.coverImage?.url
  || space.images?.find(item => item.image?.url)?.image?.url
  || null

const getBackgroundColor = space =>
  space.backgroundColor
  || space.settings?.theme?.style?.backgroundColor
  || '#c4b5fd'

const getSecondaryColor = space =>
  space.secondaryColor
  || space.settings?.theme?.style?.secondaryColor
  || '#fbcfe8'

const SpaceCard = ({ space }) => {
  const coverImageUrl = getCoverImageUrl(space)
  const backgroundColor = getBackgroundColor(space)
  const secondaryColor = getSecondaryColor(space)

  return (
    <Link href={`/${space.domain}`} className="group block min-w-0 text-indigo-950 no-underline">
      <div
        className="relative aspect-[4/3] h-[200px] w-[80%] overflow-hidden rounded-xl shadow-sm transition group-hover:-translate-y-1 group-hover:shadow-lg"
        style={{
          backgroundColor,
          backgroundImage: coverImageUrl
            ? `url(\"${coverImageUrl}\")`
            : `linear-gradient(135deg, ${backgroundColor}, ${secondaryColor})`,
          backgroundSize: 'contain',
          backgroundPosition: 'center',
          backgroundRepeat: 'no-repeat',
        }}
        role="img"
        aria-label={`${space.name} cover`}
      >
        {!coverImageUrl && (
          <span className="absolute inset-0 flex items-center justify-center bg-black/10 text-5xl font-bold text-white">
            {space.name?.charAt(0) || 'S'}
          </span>
        )}
      </div>
      <h3 className="mt-3 text-lg font-semibold">{space.name}</h3>
    </Link>
  )
}

const SpaceCards = ({ spaces = [] }) => (
  <div className="grid w-full grid-cols-1 gap-x-6 gap-y-8 sm:grid-cols-2 lg:grid-cols-3">
    {spaces.map(space => <SpaceCard key={space.id} space={space} />)}
  </div>
)

export default SpaceCards
