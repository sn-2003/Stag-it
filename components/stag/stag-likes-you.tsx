"use client";

import { useState, useEffect } from 'react';
import { useSwipeable } from 'react-swipeable';
import { motion, AnimatePresence } from 'framer-motion';
import { useSession } from 'next-auth/react';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import Image from 'next/image';
import { toast } from 'sonner';
import { 
  Heart, 
  Eye, 
  MapPin, 
  Star,
  X,
  ChevronLeft,
  ChevronRight,
  UserCircle
} from "lucide-react";

interface Like {
  id: string;
  girl: {
    id: string;
    name: string;
    image?: string;
    dateOfBirth?: string;
    bio?: string;
    characteristics?: Record<string, any> | null;
    prompts?: Record<string, any> | null;
    preferences?: {
      preferredMusicGenres?: string[];
      preferredEventTypes?: string[];
    } | null;
    photos?: Array<{
      id: string;
      url: string;
      order: number;
    }>;
  };
  boy: {
    id: string;
    name: string;
    image?: string;
    dateOfBirth?: string;
    bio?: string;
    characteristics?: Record<string, any> | null;
    prompts?: Record<string, any> | null;
    preferences?: {
      preferredMusicGenres?: string[];
      preferredEventTypes?: string[];
    } | null;
    photos?: Array<{
      id: string;
      url: string;
      order: number;
    }>;
  };
  request: {
    note?: string;
    distance?: number;
    preferredClub?: {
      id: string;
      name: string;
      location: string;
    };
  };
}

function calculateAge(dateOfBirth: string): number {
  const birthDate = new Date(dateOfBirth);
  const today = new Date();
  let age = today.getFullYear() - birthDate.getFullYear();
  const monthDiff = today.getMonth() - birthDate.getMonth();
  if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < birthDate.getDate())) {
    age--;
  }
  return age;
}

const variants = {
  enter: (direction: number) => ({
    x: direction > 0 ? 1000 : -1000,
    opacity: 0
  }),
  center: {
    zIndex: 1,
    x: 0,
    opacity: 1
  },
  exit: (direction: number) => ({
    zIndex: 0,
    x: direction < 0 ? 1000 : -1000,
    opacity: 0
  })
};

const swipeConfidenceThreshold = 10000;
const swipePower = (offset: number, velocity: number) => {
  return Math.abs(offset) * velocity;
};

// Helper function to get first letter of name
const getInitial = (name: string) => {
  return name.charAt(0).toUpperCase()
}

function ProfileModal({ like, onClose, onConfirm }: { 
  like: Like, 
  onClose: () => void,
  onConfirm: (matchId: string) => void 
}) {
  const { data: session } = useSession();
  const liker = like.girl.id === session?.user?.id ? like.boy : like.girl;
  const photos = liker.photos || [];
  const hasPhotos = photos.length > 0;
  const userAge = liker.dateOfBirth ? calculateAge(liker.dateOfBirth) : undefined;

  const [[page, direction], setPage] = useState([0, 0]);
  const imageIndex = hasPhotos ? (page % photos.length + photos.length) % photos.length : 0;
  const currentPhoto = hasPhotos ? photos[imageIndex] : null;

  const paginate = (newDirection: number) => {
    setPage([page + newDirection, newDirection]);
  };

  const handleNextPhoto = () => paginate(1);
  const handlePrevPhoto = () => paginate(-1);

  const swipeHandlers = useSwipeable({
    onSwipedLeft: () => handleNextPhoto(),
    onSwipedRight: () => handlePrevPhoto(),
    preventScrollOnSwipe: true,
    trackMouse: true
  });
  
  return (
    <div className="fixed inset-0 bg-black/80 backdrop-blur-sm z-50 flex items-center justify-center p-4">
      <div className="bg-black/90 rounded-2xl max-w-2xl w-full max-h-[90vh] overflow-y-auto mobile-scroll">
        <div className="p-6">
          <div className="flex justify-between items-start mb-4">
            <h2 className="text-2xl font-bold text-white">{getInitial(liker.name)}'s Profile</h2>
            <Button 
              variant="ghost" 
              size="icon" 
              onClick={onClose}
              className="text-gray-400 hover:text-white"
            >
              <X className="w-5 h-5" />
            </Button>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* Left side: Photo */}
            <div {...swipeHandlers} className="relative h-96 w-full rounded-2xl overflow-hidden bg-gradient-to-br from-pink-500/20 to-purple-500/20 cursor-grab active:cursor-grabbing">
              <AnimatePresence initial={false} custom={direction}>
                {currentPhoto ? (
                  <motion.div
                    key={page}
                    className="w-full h-full absolute"
                    custom={direction}
                    variants={variants}
                    initial="enter"
                    animate="center"
                    exit="exit"
                    transition={{ x: { type: "spring", stiffness: 300, damping: 30 }, opacity: { duration: 0.2 } }}
                    drag="x"
                    dragConstraints={{ left: 0, right: 0 }}
                    dragElastic={1}
                    onDragEnd={(e, { offset, velocity }) => {
                      const swipe = swipePower(offset.x, velocity.x);
                      if (swipe < -swipeConfidenceThreshold) {
                        paginate(1);
                      } else if (swipe > swipeConfidenceThreshold) {
                        paginate(-1);
                      }
                    }}
                  >
                    <Image
                      src={currentPhoto.url}
                      alt={`${liker.name}'s photo`}
                      fill
                      className="object-cover"
                      priority
                    />
                  </motion.div>
                ) : (
                  <div className="flex items-center justify-center h-full">
                    <UserCircle className="w-32 h-32 text-white/50" />
                  </div>
                )}
              </AnimatePresence>
              
              {/* Photo Navigation */}
              {hasPhotos && photos.length > 1 && (
                <>
                  <div className="absolute top-2 left-2 bg-black/50 backdrop-blur-sm rounded-full px-2 py-1 text-white text-xs z-10">
                    {imageIndex + 1} / {photos.length}
                  </div>
                  <button
                    onClick={(e) => { e.preventDefault(); e.stopPropagation(); handlePrevPhoto(); }}
                    className="absolute left-2 top-1/2 -translate-y-1/2 bg-black/50 backdrop-blur-sm rounded-full p-2 text-white hover:bg-black/70 transition-colors z-10"
                  >
                    <ChevronLeft className="w-4 h-4" />
                  </button>
                  <button
                    onClick={(e) => { e.preventDefault(); e.stopPropagation(); handleNextPhoto(); }}
                    className="absolute right-2 top-1/2 -translate-y-1/2 bg-black/50 backdrop-blur-sm rounded-full p-2 text-white hover:bg-black/70 transition-colors z-10"
                  >
                    <ChevronRight className="w-4 h-4" />
                  </button>
                  <div className="absolute bottom-2 left-1/2 -translate-x-1/2 flex gap-1 z-10">
                    {photos.map((_, index) => (
                      <div
                        key={index}
                        className={`w-2 h-2 rounded-full transition-colors ${
                          index === imageIndex ? 'bg-white' : 'bg-white/50'
                        }`}
                      />
                    ))}
                  </div>
                </>
              )}
              
              {/* Basic Info Overlay */}
              <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/40 to-transparent z-20" />
              <div className="absolute bottom-0 left-0 right-0 p-6 z-30">
                <h3 className="text-3xl font-bold text-white mb-2">
                  {getInitial(liker.name.split(' ')[0])}, {userAge}
                </h3>
                {like.request?.distance !== undefined && (
                  <div className="flex items-center gap-3 text-white/90 mb-2">
                    <MapPin className="w-4 h-4" />
                    <span>{like.request.distance} km away</span>
                  </div>
                )}
                {like.request?.preferredClub && (
                  <div className="flex items-center gap-2">
                    <Star className="w-4 h-4 text-yellow-400" />
                    <span className="text-yellow-300 text-sm">
                      Prefers {like.request.preferredClub.name}
                    </span>
                  </div>
                )}
              </div>
            </div>

            {/* Right side: Detailed Info */}
            <div className="max-h-96 overflow-y-auto mobile-scroll pr-2">
              <style jsx>{`
                .mobile-scroll {
                  -webkit-overflow-scrolling: touch;
                  scrollbar-width: thin;
                  scrollbar-color: rgba(255, 255, 255, 0.3) transparent;
                }
                .mobile-scroll::-webkit-scrollbar {
                  width: 6px;
                }
                .mobile-scroll::-webkit-scrollbar-track {
                  background: transparent;
                }
                .mobile-scroll::-webkit-scrollbar-thumb {
                  background-color: rgba(255, 255, 255, 0.3);
                  border-radius: 3px;
                }
              `}</style>
              <div className="space-y-4">
                {liker.bio && (
                  <div>
                    <h4 className="text-white font-semibold mb-2">About</h4>
                    <p className="text-gray-300 text-sm">{liker.bio}</p>
                  </div>
                )}
                
                {liker.characteristics && (liker.characteristics.height || (liker.characteristics.lookingFor && Array.isArray(liker.characteristics.lookingFor) && liker.characteristics.lookingFor.length > 0)) && (
                  <div>
                    <h4 className="text-white font-semibold mb-2">Characteristics</h4>
                    <div className="flex flex-wrap gap-2">
                      {liker.characteristics.height && (
                        <Badge variant="secondary" className="bg-pink-500/20 text-pink-300 border-pink-500/30 px-2 py-0.5">
                          {liker.characteristics.height}
                        </Badge>
                      )}
                      {liker.characteristics.lookingFor && Array.isArray(liker.characteristics.lookingFor) && liker.characteristics.lookingFor.map((characteristic, index) => (
                        <Badge key={index} variant="secondary" className="bg-pink-500/20 text-pink-300 border-pink-500/30 px-2 py-0.5">
                          {characteristic}
                        </Badge>
                      ))}
                    </div>
                  </div>
                )}
                
                {liker.preferences && (liker.preferences.preferredMusicGenres?.length || liker.preferences.preferredEventTypes?.length) && (
                  <div>
                    <h4 className="text-white font-semibold mb-2">Vibe</h4>
                    <div className="flex flex-wrap gap-2">
                      {liker.preferences.preferredMusicGenres?.map((genre, index) => (
                        <Badge key={`music-${index}`} variant="secondary" className="bg-purple-500/20 text-purple-300 border-purple-500/30 px-2 py-0.5">
                          {genre}
                        </Badge>
                      ))}
                      {liker.preferences.preferredEventTypes?.map((eventType, index) => (
                        <Badge key={`event-${index}`} variant="secondary" className="bg-blue-500/20 text-blue-300 border-blue-500/30 px-2 py-0.5">
                          {eventType}
                        </Badge>
                      ))}
                    </div>
                  </div>
                )}
                
                {liker.prompts && Object.keys(liker.prompts).length > 0 && (
                  <div>
                    <h4 className="text-white font-semibold mb-2">Prompts</h4>
                    <div className="space-y-3">
                      {Object.entries(liker.prompts).map(([key, value]) => {
                        // Map prompt keys to actual question text
                        const getPromptQuestion = (promptKey: string) => {
                          switch (promptKey) {
                            case 'prompt1':
                              return "I'm looking for someone who...";
                            case 'prompt2':
                              return "My ideal event partner would...";
                            case 'prompt3':
                              return "When it comes to events, I'm all about...";
                            case 'prompt4':
                              return "My perfect weekend plan involves...";
                            case 'prompt5':
                              return "Dealbreaker for me is someone who...";
                            default:
                              return promptKey;
                          }
                        };
                        
                        return (
                          <div key={key} className="bg-white/5 rounded-lg p-3">
                            <p className="text-gray-400 text-xs mb-1">{getPromptQuestion(key)}</p>
                            <p className="text-white text-sm">{String(value)}</p>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}
                
              </div>
            </div>
          </div>

          {/* Action Buttons */}
          <div className="flex gap-4 mt-6">
            <Button
              onClick={() => {
                onConfirm(like.id);
                onClose();
              }}
              className="flex-1 bg-gradient-to-r from-pink-600 to-purple-600 hover:from-pink-700 hover:to-purple-700 text-white rounded-xl py-3 font-semibold"
            >
              <Heart className="w-5 h-5 mr-2" />
              Match
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}

export function StagLikesYou() {
  const { data: session, status } = useSession();
  const [likes, setLikes] = useState<Like[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedLike, setSelectedLike] = useState<Like | null>(null);

  // Immediate session validation for critical likes functionality
  useEffect(() => {
    if (status === 'unauthenticated') {
      console.error('User not authenticated for likes');
      setLoading(false);
    }
  }, [status]);

  useEffect(() => {
    fetchLikes();
  }, []);

  const fetchLikes = async () => {
    try {
      const response = await fetch('/api/stag/requests/likes');
      const data = await response.json();
      if (data.success) {
        setLikes(data.likes);
      }
    } catch (error) {
      console.error('Error fetching likes:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleConfirm = async (matchId: string) => {
    try {
      const response = await fetch('/api/stag/matches/confirm', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ matchId }),
      });
      const data = await response.json();
      if (data.success) {
        toast.success('Match confirmed!');
        fetchLikes(); // Refresh the list
      } else {
        toast.error(data.error || 'Failed to confirm match');
      }
    } catch (error) {
      toast.error('Something went wrong');
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-purple-600" />
      </div>
    );
  }

  return (
    <div>
      <h2 className="text-xl font-semibold mb-4">Likes You</h2>
      {likes.length === 0 ? (
        <p>No likes yet.</p>
      ) : (
        <div className="grid gap-4">
          {likes.map((like) => {
            // The liker is the user who is NOT the current session user
            const liker = like.girl.id === session?.user?.id ? like.boy : like.girl;
            return (
              <Card key={like.id}>
                <CardContent className="p-4 flex items-center justify-between">
                  <div className="flex items-center gap-4">
                    <Image
                      src={liker.photos?.[0]?.url || liker.image || '/placeholder-user.jpg'}
                      alt={liker.name}
                      width={50}
                      height={50}
                      className="rounded-full"
                    />
                    <div>
                      <p className="font-semibold">{getInitial(liker.name)}</p>
                      <p className="text-sm text-gray-500">{liker.bio}</p>
                    </div>
                  </div>
                  <div className="flex gap-2">
                    <Button 
                      variant="outline" 
                      size="sm"
                      onClick={() => setSelectedLike(like)}
                    >
                      <Eye className="w-4 h-4 mr-2" />
                      View Profile
                    </Button>
                    <Button onClick={() => handleConfirm(like.id)}>Match</Button>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}
      
      {/* Profile Modal */}
      {selectedLike && (
        <ProfileModal 
          like={selectedLike} 
          onClose={() => setSelectedLike(null)}
          onConfirm={handleConfirm}
        />
      )}
    </div>
  );
}
