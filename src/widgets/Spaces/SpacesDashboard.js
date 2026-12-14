'use client'

import { useCallback, useEffect, useState } from 'react'
import Link from 'next/link'
import Image from 'next/image'
import { useAuth } from '@/context/AuthProvider'
import AuthButton from '@/widgets/Authentication/AuthButton'
import UserProfile from '@/widgets/Authentication/UserProfile'

const SpaceCard = ({ space }) => (
  <Link href={`/${space.domain}`} className="group block min-w-0 text-indigo-950 no-underline">
    <div
      className="relative aspect-[4/3] w-full overflow-hidden rounded-xl shadow-sm transition group-hover:-translate-y-1 group-hover:shadow-lg h-[200px] w-[80%]"
      style={{
        backgroundColor: space.backgroundColor,
        backgroundImage: space.coverImageUrl
          ? `url("${space.coverImageUrl}")`
          : `linear-gradient(135deg, ${space.backgroundColor}, ${space.secondaryColor})`,
        backgroundSize: 'contain',
        backgroundPosition: 'center',
        backgroundRepeat: 'no-repeat'
      }}
      role="img"
      aria-label={`${space.name} cover`}
    >
      {!space.coverImageUrl && (
        <span className="absolute inset-0 flex items-center justify-center bg-black/10 text-5xl font-bold text-white">
          {space.name?.charAt(0) || 'S'}
        </span>
      )}
    </div>
    <h3 className="mt-3 text-lg font-semibold">{space.name}</h3>
  </Link>
)

const SpacesGrid = ({ spaces }) => (
  <div className="grid w-full grid-cols-1 gap-x-6 gap-y-8 sm:grid-cols-2 lg:grid-cols-3">
    {spaces.map(space => <SpaceCard key={space.id} space={space} />)}
  </div>
)

const SpacesDashboard = () => {
  const { user, loading: authLoading } = useAuth()
  const [ownedSpaces, setOwnedSpaces] = useState([])
  const [isLoadingOwned, setIsLoadingOwned] = useState(true)
  const [exploreSpaces, setExploreSpaces] = useState([])
  const [nextPage, setNextPage] = useState(1)
  const [hasNextPage, setHasNextPage] = useState(false)
  const [isLoadingExplore, setIsLoadingExplore] = useState(true)
  const [isLoadingMore, setIsLoadingMore] = useState(false)
  const [loadError, setLoadError] = useState('')

  useEffect(() => {
    if (authLoading) return undefined

    let isCurrent = true
    const loadDashboard = async () => {
      if (!user) {
        setOwnedSpaces([])
        setExploreSpaces([])
        setIsLoadingOwned(false)
        setIsLoadingExplore(false)
        return
      }

      setIsLoadingOwned(true)
      setIsLoadingExplore(true)
      setLoadError('')

      try {
        const [ownedResponse, exploreResponse] = await Promise.all([
          fetch('/api/spaces/owned', { credentials: 'include' }),
          fetch('/api/spaces/explore?page=1&limit=9', { credentials: 'include' }),
        ])
        if (!ownedResponse.ok || !exploreResponse.ok) throw new Error('Could not load your spaces.')

        const [ownedData, exploreData] = await Promise.all([
          ownedResponse.json(),
          exploreResponse.json(),
        ])
        if (isCurrent) {
          setOwnedSpaces(ownedData.spaces || [])
          setExploreSpaces(exploreData.docs || [])
          setHasNextPage(Boolean(exploreData.hasNextPage))
          setNextPage(exploreData.nextPage || 2)
        }
      } catch (error) {
        if (isCurrent) setLoadError(error.message || 'Could not load spaces.')
      } finally {
        if (isCurrent) {
          setIsLoadingOwned(false)
          setIsLoadingExplore(false)
        }
      }
    }

    loadDashboard()
    return () => { isCurrent = false }
  }, [user?.id, authLoading])

  const loadMore = useCallback(async () => {
    if (!hasNextPage || isLoadingMore) return
    setIsLoadingMore(true)
    try {
      const response = await fetch(`/api/spaces/explore?page=${nextPage}&limit=9`, { credentials: 'include' })
      if (!response.ok) throw new Error('Could not load more spaces.')
      const data = await response.json()
      setExploreSpaces(current => {
        const existingIds = new Set(current.map(space => space.id))
        return [...current, ...(data.docs || []).filter(space => !existingIds.has(space.id))]
      })
      setHasNextPage(Boolean(data.hasNextPage))
      setNextPage(data.nextPage || nextPage + 1)
    } catch (error) {
      setLoadError(error.message || 'Could not load more spaces.')
    } finally {
      setIsLoadingMore(false)
    }
  }, [hasNextPage, isLoadingMore, nextPage])

  const headingClass = 'mb-6 text-3xl font-bold text-indigo-950 sm:text-4xl'

  return (
    <div className="min-h-screen bg-yellow-50 text-indigo-950">
      <header className="mx-auto flex w-full max-w-7xl items-center px-4 py-4">
        <Link href="/" className="flex items-center gap-3">
          <Image src="/logo.png" alt="Portal logo" width={48} height={48} className='pr-4' />
          <span className="font-mono text-lg">Portal</span>
        </Link>
        <div className="ml-auto flex items-center gap-4">
          {user && (
            <Link href="/create" className="rounded-lg bg-purple-600 px-4 py-2 font-mono text-sm font-semibold text-white hover:bg-purple-700">
              Create a Space
            </Link>
          )}
          {user ? <UserProfile /> : <AuthButton />}
        </div>
      </header>

      <main className="mx-auto w-full max-w-7xl px-4 pb-16 pt-8">
        {user && (
          <section className="mb-14">
            <h1 className={headingClass}>Your Spaces</h1>
            {isLoadingOwned ? (
              <p className="text-gray-600">Loading your spaces…</p>
            ) : ownedSpaces.length ? (
              <SpacesGrid spaces={ownedSpaces} />
            ) : (
              <p className="text-gray-600">
                You haven’t created a space yet. <Link className="font-semibold text-purple-700 underline" href="/create">Create your first space</Link>.
              </p>
            )}
          </section>
        )}

        <section>
          <h2 className={headingClass}>Explore</h2>
          {isLoadingExplore ? (
            <p className="text-gray-600">Loading spaces…</p>
          ) : exploreSpaces.length ? (
            <SpacesGrid spaces={exploreSpaces} />
          ) : (
            <p className="text-gray-600">No other spaces to explore yet.</p>
          )}

          {hasNextPage && (
            <div className="mt-10 flex justify-center">
              <button
                type="button"
                onClick={loadMore}
                disabled={isLoadingMore}
                className="rounded-lg bg-purple-600 px-6 py-3 font-mono font-semibold text-white transition hover:bg-purple-700 disabled:cursor-wait disabled:opacity-60"
              >
                {isLoadingMore ? 'Loading…' : 'Load More'}
              </button>
            </div>
          )}
          {loadError && <p className="mt-4 text-center text-red-700" role="alert">{loadError}</p>}
        </section>
      </main>

      <footer className="mt-auto flex w-full justify-center border-t border-gray-200 py-8 text-sm text-gray-500">
        &copy; {new Date().getFullYear()} Portal. All rights reserved.
      </footer>
    </div>
  )
}

export default SpacesDashboard
