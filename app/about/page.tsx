import { Metadata } from 'next';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import Link from 'next/link';

export const metadata: Metadata = {
  title: 'About Us | Stag It',
  description: 'Learn more about Stag It and our mission to revolutionize event management for college clubs and organizations.',
};

export default function AboutUs() {
  return (
    <div className="container mx-auto px-4 py-12 max-w-4xl">
      <div className="text-center mb-12">
        <h1 className="text-4xl font-bold mb-4">About Stag It</h1>
        <p className="text-xl text-muted-foreground">Empowering clubs to manage events and payments seamlessly</p>
      </div>

      <Card className="bg-card/50 backdrop-blur-sm mb-8">
        <CardContent className="p-8 space-y-6">
          <section>
            <h2 className="text-2xl font-semibold mb-4">Our Story</h2>
            <p className="mb-4">
              Stag It was born out of a simple idea: to make event management for clubs as smooth and efficient as possible. 
              We understand the challenges that come with organizing events - from managing registrations to handling payments 
              and everything in between. Our platform is designed for clubs and event managers, with the goal of taking the hassle 
              out of event management.
            </p>
            <p>
              Since our inception, we've been committed to providing a comprehensive solution that addresses the unique needs 
              of clubs and event managers. Our platform continues to evolve based on feedback from our users, ensuring 
              we're always meeting the changing demands of clubbing culture
            </p>
          </section>

          <section>
            <h2 className="text-2xl font-semibold mb-4">Our Mission</h2>
            <p className="mb-4">
              At Stag It, our mission is to empower clubbing and event organizations by providing them with the tools they need to 
              create, manage, and grow successful events. We believe that by simplifying the administrative aspects of 
              event management, we can help clubs focus on what truly matters - creating memorable experiences and 
              building meaningful connections on campus. We ensure accessibility and security 
              by capping ticket prices at a maximum of ₹5,000 INR per ticket, making events more 
              accessible while maintaining premium quality experiences.
            </p>
          </section>

          <section>
            <h2 className="text-2xl font-semibold mb-4">Our Values</h2>
            <div className="grid md:grid-cols-2 gap-6">
              <div className="p-4 bg-muted/30 rounded-lg">
                <h3 className="text-lg font-medium mb-2">Innovation</h3>
                <p className="text-muted-foreground">
                  We're constantly exploring new ways to improve our platform and stay ahead of the curve in event management technology.
                </p>
              </div>
              <div className="p-4 bg-muted/30 rounded-lg">
                <h3 className="text-lg font-medium mb-2">Community</h3>
                <p className="text-muted-foreground">
                  We're proud to be part of the clubbing community and are committed to giving back and supporting club initiatives.
                </p>
              </div>
              <div className="p-4 bg-muted/30 rounded-lg">
                <h3 className="text-lg font-medium mb-2">Reliability</h3>
                <p className="text-muted-foreground">
                  We understand the importance of reliability when it comes to event management, and we take that responsibility seriously.
                </p>
              </div>
              <div className="p-4 bg-muted/30 rounded-lg">
                <h3 className="text-lg font-medium mb-2">Accessibility</h3>
                <p className="text-muted-foreground">
                  We believe that event management tools should be accessible to all event organizations, regardless of size or budget.
                </p>
              </div>
            </div>
          </section>

          

          <section className="pt-4">
            <div className="text-center">
              <h3 className="text-xl font-medium mb-4">Ready to get started?</h3>
              <Button asChild size="lg">
                <Link href="/signup">Join Stag It Today</Link>
              </Button>
              
            </div>
          </section>
        </CardContent>
      </Card>
    </div>
  );
}
