import React from 'react'

export const environmentNames = ['park', 'night', 'beach', 'ocean', 'city']

const Environment = ({ environment, contained = false }) => {
    // Fill the full page when contained; standalone space backgrounds remain viewport-sized.
    const halfHeightClass = contained ? 'h-1/2' : 'h-[50vh]'
    const environmentClass = `${contained ? 'absolute inset-0' : 'fixed top-0 left-0 h-screen'} w-full -z-[2] overflow-hidden animate-fade-in`

    // environment components
    const sky = <div className={`${halfHeightClass} bg-[#87C1E9]`} />
    const grass = <div className={`${halfHeightClass} bg-[#89BA38]`} />
    const nightSky = <div className={`${halfHeightClass} bg-[#1a1a2e]`} />
    const concrete = <div className={`${halfHeightClass} bg-[#808080]`} />
    const water = <div className={`${halfHeightClass} bg-[#0077be]`} />
    const sand = <div className={`${halfHeightClass} bg-[#e6be8a]`} />
  
    // environment configurations
    const environments = {
        park: (
            <div className={environmentClass}>
                {sky}
                {grass}
            </div>
        ),
        night: (
            <div className={environmentClass}>
                {nightSky}
                {concrete}
            </div>
        ),
        beach: (
            <div className={environmentClass}>
                {sky}
                {sand}
            </div>
        ),
        ocean: (
            <div className={environmentClass}>
                {sky}
                {water}
            </div>
        ),
        city: (
            <div className={environmentClass}>
                {sky}
                {concrete}
            </div>
        )
    }

    // Return the requested environment configuration or default to park
    return environments[environment] || environments.park
}

export default Environment