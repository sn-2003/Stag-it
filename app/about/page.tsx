import { Metadata } from 'next';
import Link from 'next/link';
import { 
  Users, 
  Target, 
  Heart, 
  Shield, 
  Zap,
  Star
} from 'lucide-react';
import LandingNavbar from '@/components/landing/navbar';
import LandingFooter from '@/components/landing/footer';

export const metadata: Metadata = {
  title: 'About Us | Stag-it',
  description: 'Discover how Stag-it is revolutionizing dating with community-first events and real connections.',
};

export default function AboutUs() {
  const values = [
    {
      icon: Zap,
      title: 'Innovation',
      description: 'Smart matching and event-based dating that goes beyond surface-level swipes.',
      color: 'from-rose-600 to-pink-600'
    },
    {
      icon: Users,
      title: 'Community',
      description: 'Building meaningful connections through curated events and shared experiences.',
      color: 'from-pink-600 to-rose-600'
    },
    {
      icon: Shield,
      title: 'Safety',
      description: 'Profile verification and privacy controls to keep dating comfortable and secure.',
      color: 'from-rose-600 to-blue-600'
    },
    {
      icon: Heart,
      title: 'Authenticity',
      description: 'Real people, real dates, real connections - no fake profiles or bots.',
      color: 'from-pink-600 to-red-600'
    }
  ];

  return (
    <main>
      <LandingNavbar />
      
      {/* Hero Section */}
      <section className="bg-gradient-to-b from-white to-slate-50">
        <div className="mx-auto max-w-7xl px-6 pt-16 pb-12">
          <div className="text-center">
            <div className="mx-auto mb-6 flex h-16 w-16 items-center justify-center rounded-full bg-rose-100">
              <Star className="h-8 w-8 text-rose-600" />
            </div>
            <h1 className="text-4xl font-extrabold tracking-tight text-slate-900 sm:text-5xl">
              About <span className="text-rose-600">Stag-it</span>
            </h1>
            <p className="mt-6 text-lg leading-7 text-slate-600 max-w-3xl mx-auto">
              We're transforming dating by bringing people together through curated events and smart matching. 
              No more endless swiping - just real connections with people who want to meet.
            </p>
          </div>
        </div>
      </section>

      {/* Our Story & Mission */}
      <section className="bg-white py-16">
        <div className="mx-auto max-w-7xl px-6">
          <div className="grid items-center gap-12 lg:grid-cols-2">
            {/* Our Story */}
            <div>
              <h2 className="text-3xl font-bold text-slate-900 mb-6">Our Story</h2>
              <div className="space-y-4 text-slate-600">
                <p className="leading-relaxed">
                  Stag-it emerged from a simple observation: dating apps focus on endless swiping, 
                  but people actually want to meet. We recognized the need for a platform that 
                  bridges the gap between online matching and real-life connections.
                </p>
                <p className="leading-relaxed">
                  Born from the vibrant energy of community events, our platform continues to evolve 
                  through constant innovation and feedback from the people we serve.
                </p>
              </div>
            </div>

            {/* Our Mission */}
            <div>
              <h2 className="text-3xl font-bold text-slate-900 mb-6">Our Mission</h2>
              <div className="space-y-4 text-slate-600">
                <p className="leading-relaxed">
                  We're on a mission to make dating more intentional by combining community events 
                  with smart matching. Our platform empowers people to focus on what truly 
                  matters - creating memorable experiences and building meaningful connections.
                </p>
                <div className="mt-6 inline-flex items-center gap-2 rounded-full bg-rose-50 px-4 py-2">
                  <Heart className="h-4 w-4 text-rose-600" />
                  <span className="text-sm text-rose-700 font-medium">Real connections, not just matches</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Our Values */}
      <section className="bg-slate-50 py-16">
        <div className="mx-auto max-w-7xl px-6">
          <div className="text-center mb-12">
            <h2 className="text-3xl font-bold text-slate-900 mb-4">Our Core Values</h2>
            <p className="text-lg text-slate-600 max-w-2xl mx-auto">
              The principles that guide everything we do
            </p>
          </div>
          
          <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-6">
            {values.map((value, index) => (
              <div 
                key={index}
                className="rounded-3xl bg-white p-6 shadow-sm border border-slate-100 hover:shadow-md transition-shadow"
              >
                <div className={`w-12 h-12 bg-gradient-to-r ${value.color} rounded-xl flex items-center justify-center mb-4`}>
                  <value.icon className="w-6 h-6 text-white" />
                </div>
                <h3 className="text-lg font-semibold text-slate-900 mb-3">{value.title}</h3>
                <p className="text-slate-600 text-sm leading-relaxed">{value.description}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* StagMatching Feature */}
      <section className="bg-white py-16">
        <div className="mx-auto max-w-7xl px-6">
          <div className="text-center mb-12">
            <div className="inline-flex items-center gap-2 mb-6 rounded-full bg-rose-50 px-4 py-2">
              <Heart className="h-4 w-4 text-rose-600" />
              <span className="text-sm text-rose-700 font-medium">StagMatching</span>
            </div>
            <h2 className="text-3xl font-bold text-slate-900 mb-4">Smart Event-Based Matching</h2>
            <p className="text-lg text-slate-600 max-w-3xl mx-auto">
              Connect with like-minded individuals and find the perfect companion for your events
            </p>
          </div>
          
          <div className="grid lg:grid-cols-2 gap-8">
            <div className="rounded-3xl bg-gradient-to-tr from-rose-50 to-white p-8 shadow-sm border border-slate-100">
              <div className="flex items-center gap-3 mb-6">
                <div className="w-12 h-12 bg-gradient-to-r from-rose-600 to-pink-600 rounded-xl flex items-center justify-center">
                  <Users className="w-6 h-6 text-white" />
                </div>
                <h3 className="text-2xl font-bold text-slate-900">Smart Matching</h3>
              </div>
              
              <div className="space-y-4 text-slate-600">
                <p className="leading-relaxed">
                  Our innovative StagMatching feature helps you find the perfect event companion based on shared interests, 
                  location preferences, and event choices.
                </p>
                <ul className="space-y-2">
                  <li className="flex items-start gap-3">
                    <div className="mt-1 h-5 w-5 rounded-full bg-rose-100 text-rose-600 flex items-center justify-center text-xs">✓</div>
                    <span>Location-based matching with preferred venues</span>
                  </li>
                  <li className="flex items-start gap-3">
                    <div className="mt-1 h-5 w-5 rounded-full bg-rose-100 text-rose-600 flex items-center justify-center text-xs">✓</div>
                    <span>Event-specific companion requests</span>
                  </li>
                  <li className="flex items-start gap-3">
                    <div className="mt-1 h-5 w-5 rounded-full bg-rose-100 text-rose-600 flex items-center justify-center text-xs">✓</div>
                    <span>Secure in-app messaging and chat</span>
                  </li>
                </ul>
              </div>
            </div>
            
            <div className="rounded-3xl bg-gradient-to-tr from-pink-50 to-white p-8 shadow-sm border border-slate-100">
              <div className="flex items-center gap-3 mb-6">
                <div className="w-12 h-12 bg-gradient-to-r from-pink-600 to-rose-600 rounded-xl flex items-center justify-center">
                  <Shield className="w-6 h-6 text-white" />
                </div>
                <h3 className="text-2xl font-bold text-slate-900">Safe & Secure</h3>
              </div>
              
              <div className="space-y-4 text-slate-600">
                <p className="leading-relaxed">
                  Your safety and privacy are our top priorities. StagMatching includes comprehensive privacy settings, 
                  user verification, and moderation features.
                </p>
                <ul className="space-y-2">
                  <li className="flex items-start gap-3">
                    <div className="mt-1 h-5 w-5 rounded-full bg-pink-100 text-pink-600 flex items-center justify-center text-xs">✓</div>
                    <span>Advanced privacy controls and profile settings</span>
                  </li>
                  <li className="flex items-start gap-3">
                    <div className="mt-1 h-5 w-5 rounded-full bg-pink-100 text-pink-600 flex items-center justify-center text-xs">✓</div>
                    <span>User blocking and reporting features</span>
                  </li>
                  <li className="flex items-start gap-3">
                    <div className="mt-1 h-5 w-5 rounded-full bg-pink-100 text-pink-600 flex items-center justify-center text-xs">✓</div>
                    <span>Secure messaging with read receipts</span>
                  </li>
                </ul>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="bg-rose-600 py-12">
        <div className="mx-auto max-w-7xl px-6 text-center text-white">
          <h3 className="text-2xl font-semibold mb-4">Ready to meet people who get you?</h3>
          <p className="text-lg opacity-90 mb-8 max-w-2xl mx-auto">
            Join Stag-it today and start turning matches into real connections.
          </p>
          <div className="flex justify-center gap-4">
            <Link href="/auth/signup" className="inline-flex items-center rounded-md bg-white px-8 py-3 text-sm font-semibold text-rose-600 shadow hover:bg-gray-50">
              Get Started
            </Link>
            <Link href="/download" className="inline-flex items-center rounded-md border border-white/30 px-8 py-3 text-sm font-semibold text-white hover:bg-white/10">
              Download App
            </Link>
          </div>
        </div>
      </section>

      <LandingFooter />
    </main>
  );
}
