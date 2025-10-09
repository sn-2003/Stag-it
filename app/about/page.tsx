import { Metadata } from 'next';
import { Button } from '@/components/ui/button';
import Link from 'next/link';
import { 
  Sparkles, 
  Users, 
  Target, 
  Heart, 
  Shield, 
  Zap,
  ArrowRight,
  Star
} from 'lucide-react';

export const metadata: Metadata = {
  title: 'About Us | Stag It',
  description: 'Discover how Stag It is revolutionizing event management with cutting-edge technology and seamless experiences.',
};

export default function AboutUs() {
  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-950 via-black to-slate-900 text-white overflow-hidden relative">
      {/* Background Effects */}
      <div className="fixed inset-0 z-0">
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-purple-900/20 via-black to-black" />
        <div className="absolute top-0 left-1/4 w-96 h-96 bg-purple-600/10 rounded-full mix-blend-multiply filter blur-3xl animate-blob" />
        <div className="absolute top-0 right-1/4 w-96 h-96 bg-pink-600/10 rounded-full mix-blend-multiply filter blur-3xl animate-blob animation-delay-2000" />
        <div className="absolute inset-0 bg-gradient-to-t from-black/40 to-transparent" />
        
        {/* Sparkle Particles */}
        {[...Array(12)].map((_, i) => (
          <div 
            key={i}
            className="absolute rounded-full bg-white/60 animate-sparkle"
            style={{
              width: `${Math.random() * 3 + 1}px`,
              height: `${Math.random() * 3 + 1}px`,
              left: `${Math.random() * 100}%`,
              top: `${Math.random() * 100}%`,
              animationDelay: `${Math.random() * 3}s`,
              animationDuration: `${Math.random() * 2 + 1}s`,
              opacity: Math.random() * 0.4 + 0.2
            }}
          />
        ))}
      </div>

      <div className="relative z-10 container mx-auto px-4 py-20 max-w-6xl">
        {/* Hero Section */}
        <div className="text-center mb-20 relative">
          <div className="absolute -top-6 -left-6 w-16 h-16 bg-purple-500/20 rounded-full filter blur-xl animate-pulse" />
          <div className="absolute -bottom-6 -right-6 w-20 h-20 bg-pink-500/20 rounded-full filter blur-xl animate-pulse animation-delay-1000" />
          
          <div className="inline-flex items-center gap-2 mb-6 px-4 py-2 bg-white/5 backdrop-blur-sm border border-white/10 rounded-full">
            <Sparkles className="w-4 h-4 text-purple-400" />
            <span className="text-sm text-purple-300 font-medium">Revolutionizing Event Management</span>
          </div>
          
          <h1 className="text-5xl md:text-6xl font-bold mb-6 bg-gradient-to-r from-white via-purple-200 to-pink-200 bg-clip-text text-transparent">
            About Stag It
          </h1>
          <p className="text-xl md:text-2xl text-gray-300 max-w-3xl mx-auto leading-relaxed">
            Empowering clubs to create unforgettable events with cutting-edge technology and seamless experiences
          </p>
        </div>

        {/* Main Content */}
        <div className="grid lg:grid-cols-2 gap-12 mb-20">
          {/* Our Story */}
          <div className="bg-black/40 border border-white/10 backdrop-blur-xl rounded-3xl p-8 relative overflow-hidden group hover:border-purple-500/30 transition-all duration-500">
            <div className="absolute top-0 right-0 w-32 h-32 bg-gradient-to-br from-purple-600/20 to-pink-600/20 rounded-full filter blur-3xl group-hover:scale-110 transition-transform duration-500" />
            
            <div className="relative z-10">
              <div className="flex items-center gap-3 mb-6">
                <div className="w-12 h-12 bg-gradient-to-r from-purple-600 to-pink-600 rounded-xl flex items-center justify-center">
                  <Star className="w-6 h-6 text-white" />
                </div>
                <h2 className="text-2xl font-bold text-white">Our Story</h2>
              </div>
              
              <div className="space-y-4 text-gray-300">
                <p className="leading-relaxed">
                  Stag It emerged from a vision to transform event management into an extraordinary experience. 
                  We recognized the challenges clubs face - from complex registrations to payment processing - 
                  and set out to create a solution that's both powerful and intuitive.
                </p>
                <p className="leading-relaxed">
                  Born from the vibrant energy of college culture, our platform continues to evolve through 
                  constant innovation and feedback from the community we serve.
                </p>
              </div>
            </div>
          </div>

          {/* Our Mission */}
          <div className="bg-black/40 border border-white/10 backdrop-blur-xl rounded-3xl p-8 relative overflow-hidden group hover:border-pink-500/30 transition-all duration-500">
            <div className="absolute top-0 right-0 w-32 h-32 bg-gradient-to-br from-pink-600/20 to-purple-600/20 rounded-full filter blur-3xl group-hover:scale-110 transition-transform duration-500" />
            
            <div className="relative z-10">
              <div className="flex items-center gap-3 mb-6">
                <div className="w-12 h-12 bg-gradient-to-r from-pink-600 to-purple-600 rounded-xl flex items-center justify-center">
                  <Target className="w-6 h-6 text-white" />
                </div>
                <h2 className="text-2xl font-bold text-white">Our Mission</h2>
              </div>
              
              <div className="space-y-4 text-gray-300">
                <p className="leading-relaxed">
                  We're on a mission to democratize event management by providing clubs with enterprise-grade 
                  tools that are accessible to everyone. Our platform empowers organizers to focus on what 
                  truly matters - creating memorable experiences and building meaningful connections.
                </p>
                <div className="inline-flex items-center gap-2 px-4 py-2 bg-gradient-to-r from-purple-600/20 to-pink-600/20 border border-purple-500/30 rounded-full">
                  <Shield className="w-4 h-4 text-purple-400" />
                  <span className="text-sm text-purple-300">Capped at ₹5,000 per ticket for accessibility</span>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Our Values */}
        <div className="mb-20">
          <div className="text-center mb-12">
            <h2 className="text-3xl md:text-4xl font-bold mb-4 bg-gradient-to-r from-purple-200 to-pink-200 bg-clip-text text-transparent">
              Our Core Values
            </h2>
            <p className="text-lg text-gray-400 max-w-2xl mx-auto">
              The principles that guide everything we do
            </p>
          </div>
          
          <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-6">
            {[
              {
                icon: Zap,
                title: 'Innovation',
                description: 'Constantly pushing boundaries with cutting-edge technology and creative solutions.',
                color: 'from-purple-600 to-pink-600'
              },
              {
                icon: Users,
                title: 'Community',
                description: 'Building meaningful connections and supporting the vibrant club ecosystem.',
                color: 'from-pink-600 to-purple-600'
              },
              {
                icon: Shield,
                title: 'Reliability',
                description: 'Enterprise-grade security and performance you can count on for every event.',
                color: 'from-purple-600 to-blue-600'
              },
              {
                icon: Heart,
                title: 'Accessibility',
                description: 'Making powerful event management tools accessible to organizations of all sizes.',
                color: 'from-pink-600 to-red-600'
              }
            ].map((value, index) => (
              <div 
                key={index}
                className="bg-black/40 border border-white/10 backdrop-blur-xl rounded-2xl p-6 group hover:border-white/20 transition-all duration-500 hover:transform hover:scale-105"
              >
                <div className={`w-12 h-12 bg-gradient-to-r ${value.color} rounded-xl flex items-center justify-center mb-4 group-hover:scale-110 transition-transform duration-300`}>
                  <value.icon className="w-6 h-6 text-white" />
                </div>
                <h3 className="text-lg font-semibold text-white mb-3">{value.title}</h3>
                <p className="text-gray-400 text-sm leading-relaxed">{value.description}</p>
              </div>
            ))}
          </div>
        </div>

        {/* StagMatching Feature */}
        <div className="mb-20">
          <div className="text-center mb-12">
            <div className="inline-flex items-center gap-2 mb-6 px-4 py-2 bg-gradient-to-r from-purple-600/20 to-pink-600/20 border border-purple-500/30 rounded-full">
              <Heart className="w-4 h-4 text-purple-400" />
              <span className="text-sm text-purple-300 font-medium">New Feature</span>
            </div>
            <h2 className="text-3xl md:text-4xl font-bold mb-4 bg-gradient-to-r from-purple-200 to-pink-200 bg-clip-text text-transparent">
              Introducing StagMatching
            </h2>
            <p className="text-lg text-gray-400 max-w-3xl mx-auto">
              Connect with like-minded individuals and find the perfect companion for your events
            </p>
          </div>
          
          <div className="grid lg:grid-cols-2 gap-8">
            <div className="bg-black/40 border border-white/10 backdrop-blur-xl rounded-3xl p-8 relative overflow-hidden group hover:border-purple-500/30 transition-all duration-500">
              <div className="absolute top-0 right-0 w-32 h-32 bg-gradient-to-br from-purple-600/20 to-pink-600/20 rounded-full filter blur-3xl group-hover:scale-110 transition-transform duration-500" />
              
              <div className="relative z-10">
                <div className="flex items-center gap-3 mb-6">
                  <div className="w-12 h-12 bg-gradient-to-r from-purple-600 to-pink-600 rounded-xl flex items-center justify-center">
                    <Users className="w-6 h-6 text-white" />
                  </div>
                  <h3 className="text-2xl font-bold text-white">Smart Matching</h3>
                </div>
                
                <div className="space-y-4 text-gray-300">
                  <p className="leading-relaxed">
                    Our innovative StagMatching feature helps you find the perfect event companion based on shared interests, location preferences, and event choices. Whether you're looking for someone to attend a club event with or want to expand your social circle, our intelligent matching system connects you with compatible individuals.
                  </p>
                  <ul className="space-y-2">
                    <li className="flex items-center gap-2">
                      <div className="w-2 h-2 bg-purple-400 rounded-full" />
                      <span>Location-based matching with preferred clubs and venues</span>
                    </li>
                    <li className="flex items-center gap-2">
                      <div className="w-2 h-2 bg-purple-400 rounded-full" />
                      <span>Event-specific companion requests</span>
                    </li>
                    <li className="flex items-center gap-2">
                      <div className="w-2 h-2 bg-purple-400 rounded-full" />
                      <span>Secure in-app messaging and chat</span>
                    </li>
                    <li className="flex items-center gap-2">
                      <div className="w-2 h-2 bg-purple-400 rounded-full" />
                      <span>Privacy controls and user preferences</span>
                    </li>
                  </ul>
                </div>
              </div>
            </div>
            
            <div className="bg-black/40 border border-white/10 backdrop-blur-xl rounded-3xl p-8 relative overflow-hidden group hover:border-pink-500/30 transition-all duration-500">
              <div className="absolute top-0 right-0 w-32 h-32 bg-gradient-to-br from-pink-600/20 to-purple-600/20 rounded-full filter blur-3xl group-hover:scale-110 transition-transform duration-500" />
              
              <div className="relative z-10">
                <div className="flex items-center gap-3 mb-6">
                  <div className="w-12 h-12 bg-gradient-to-r from-pink-600 to-purple-600 rounded-xl flex items-center justify-center">
                    <Shield className="w-6 h-6 text-white" />
                  </div>
                  <h3 className="text-2xl font-bold text-white">Safe & Secure</h3>
                </div>
                
                <div className="space-y-4 text-gray-300">
                  <p className="leading-relaxed">
                    Your safety and privacy are our top priorities. StagMatching includes comprehensive privacy settings, user verification, and moderation features to ensure a positive experience for everyone. Control who can see your profile, manage your preferences, and communicate securely within the platform.
                  </p>
                  <ul className="space-y-2">
                    <li className="flex items-center gap-2">
                      <div className="w-2 h-2 bg-pink-400 rounded-full" />
                      <span>Advanced privacy controls and profile settings</span>
                    </li>
                    <li className="flex items-center gap-2">
                      <div className="w-2 h-2 bg-pink-400 rounded-full" />
                      <span>User blocking and reporting features</span>
                    </li>
                    <li className="flex items-center gap-2">
                      <div className="w-2 h-2 bg-pink-400 rounded-full" />
                      <span>Secure messaging with read receipts</span>
                    </li>
                    <li className="flex items-center gap-2">
                      <div className="w-2 h-2 bg-pink-400 rounded-full" />
                      <span>Request expiration and automatic cleanup</span>
                    </li>
                  </ul>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* CTA Section */}
        <div className="text-center relative">
          <div className="absolute inset-0 bg-gradient-to-r from-purple-600/20 to-pink-600/20 rounded-3xl filter blur-3xl" />
          <div className="relative bg-black/60 border border-white/20 backdrop-blur-xl rounded-3xl p-12 max-w-2xl mx-auto">
            <h3 className="text-2xl md:text-3xl font-bold mb-4 bg-gradient-to-r from-white to-purple-200 bg-clip-text text-transparent">
              Ready to Transform Your Events?
            </h3>
            <p className="text-gray-300 mb-8 text-lg">
              Join thousands of clubs already using Stag It to create unforgettable experiences.
            </p>
            <Button 
              asChild 
              size="lg" 
              className="bg-gradient-to-r from-purple-600 to-pink-600 hover:from-purple-700 hover:to-pink-700 text-white h-14 px-8 rounded-xl font-semibold text-lg transition-all duration-300 hover:scale-105 shadow-lg hover:shadow-purple-500/25"
            >
              <Link href="/auth/signup" className="flex items-center gap-2">
                Get Started Today
                <ArrowRight className="w-5 h-5" />
              </Link>
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}
