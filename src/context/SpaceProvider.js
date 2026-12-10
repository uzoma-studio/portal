'use client'

import { createContext, useContext, useState, useEffect } from 'react'
import { getCurrentSpace, fetchPages } from '../../data/fetchContent.server'
import { getCurrentUser } from '@/utils/auth';
import { useAuth } from './AuthProvider';

// Payload may return a populated relationship object depending on query depth.
// Editor state and space JSON use the page ID as the canonical value.
const normalizePageLink = (link) => {
  if (link && typeof link === 'object') return link.id ?? null;
  return link ?? null;
};

export const SpaceContext = createContext();

export const SpaceProvider = ({ children }) => {
  const [space, setSpace] = useState(null);
  const [texts, setTexts] = useState([])
  const [pages, setPages] = useState([]);
  const [posts, setPosts] = useState([])
  const [images, setImages] = useState([])
  const [settings, setSettings] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(null);
  const [lastCreatedPage, setLastCreatedPage] = useState(null);
  const [message, setMessage] = useState({ type: '', text: '' });

  const { user } = useAuth()
  const [spaceUser, setSpaceUser] = useState(null)
  const [isCurrentUserSpaceOwner, setIsCurrentUserSpaceOwner] = useState(false)

  useEffect(() => {
    async function fetchData() {
      try {
        setIsLoading(true);
        setError(null);
        
        const spaceDomain = window.location.pathname.split('/')[1];
        const space = await getCurrentSpace(spaceDomain);
        setSpace(space);
        setImages((space.images || []).map(image => ({
          ...image,
          linkToPage: normalizePageLink(image.linkToPage),
        })));
        setTexts((space.texts || []).map(text => ({
          ...text,
          linkToPage: normalizePageLink(text.linkToPage),
        })));
        setSettings(space.settings);

        const pages = await fetchPages(space.id);
        setPages(pages.docs);

        // If user has already been called by the useAuth hook, use that data instead
        const userData = user ? user : await getCurrentUser();
        setSpaceUser(userData)

        setIsCurrentUserSpaceOwner(space?.owner ? space.owner.id === userData?.id : false)

      } catch (err) {
        setError(err.message || 'Failed to load space data');
      } finally {
        setIsLoading(false);
      }
    }
    fetchData();
    
  }, []);

  return (
    <SpaceContext.Provider value={{ 
      space,
      setSpace,
      pages, 
      setPages,
      posts,
      setPosts,
      images,
      setImages,
      texts,
      setTexts,
      settings,
      setSettings,
      user: spaceUser,
      isCurrentUserSpaceOwner,
      setIsCurrentUserSpaceOwner,
      loadingState: { isLoading, error },
      lastCreatedPage,
      setLastCreatedPage,
      message,
      setMessage
    }}>
      {children}
    </SpaceContext.Provider>
  );
};

export const useSpace = () => useContext(SpaceContext);
