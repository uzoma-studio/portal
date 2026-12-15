'use client'

import React, { useEffect, useState } from 'react'
import SpaceCards from '@/widgets/Spaces/SpaceCards'
import { getFeaturedSpaces } from '../../../../data/fetchContent.server'

const PortalJumpingSection = () => {
    const [spaces, setSpaces] = useState([])

    useEffect(() => {
        const fetchSpaces = async () => {
            try {
                const response = await getFeaturedSpaces()
                setSpaces(response || [])
            } catch (error) {
                console.error(error)
            }
        }

        fetchSpaces()
    }, [])

    return (
      <>
        <h1 className="text-4xl sm:text-5xl md:text-6xl font-extrabold -mt-8 leading-tight text-indigo-900 w-full text-center">
          Portal Jumping
        </h1>
        <p className="text-lg sm:text-xl font-normal text-gray-800 mb-10 w-full text-center">
          Jump between different creative spaces built by the Portal community.
        </p>
        <section className="w-full max-w-7xl mx-auto px-4 py-8">
          <SpaceCards spaces={spaces.map(({ space }) => space).filter(Boolean)} />
        </section>
      </>
    )
}

export default PortalJumpingSection