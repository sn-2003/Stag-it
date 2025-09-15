import { Metadata } from 'next';
import { Card, CardContent } from '@/components/ui/card';

export const metadata: Metadata = {
  title: 'Terms and Conditions | Stag It',
  description: 'Terms and Conditions for Stag It - Last updated September 05, 2025',
};

export default function TermsAndConditions() {
  return (
    <div className="container mx-auto px-4 py-8 max-w-4xl">
      <div className="text-center mb-8">
        <h1 className="text-4xl font-bold mb-2">Terms and Conditions</h1>
        <p className="text-muted-foreground">Last updated: September 05, 2025</p>
      </div>

      <Card className="bg-card/50 backdrop-blur-sm">
        <CardContent className="p-6 space-y-6">
          <div className="prose max-w-none">
            {/* Introduction Section */}
            <div id="introduction">
              <p className="text-foreground/90">
                Welcome to Stag It! These Terms and Conditions outline the rules and regulations for the use of our website and services.
              </p>
              
              <p className="text-foreground/90 mt-4">
                By accessing this website, we assume you accept these terms and conditions. Do not continue to use Stag It if you do not agree to all of the terms and conditions stated on this page.
              </p>
              
              <div className="mt-6 p-4 bg-muted/30 rounded-lg">
                <p className="font-medium text-foreground/90">Company Information:</p>
                <p className="mt-2 text-foreground/80">
                  Stag It ( S Nikhil )<br />
                  Charoda, Bhilai<br />
                  Chhatisgarh 490025, India<br />
                  Email: nikhil24112003@gmail.com<br />
                  Phone: +91 7999121826
                </p>
              </div>
            </div>

            {/* Table of Contents */}
            <div id="toc" className="mt-8">
              <h2 className="text-2xl font-semibold mb-4">Table of Contents</h2>
              <ol className="list-decimal pl-6 space-y-2">
                <li><a href="#services" className="text-primary hover:underline">Our Services</a></li>
                <li><a href="#stagmatching-service" className="text-primary hover:underline">StagMatching Service</a></li>
                <li><a href="#ip" className="text-primary hover:underline">Intellectual Property Rights</a></li>
                <li><a href="#userreps" className="text-primary hover:underline">User Representations</a></li>
                <li><a href="#userreg" className="text-primary hover:underline">User Registration</a></li>
                <li><a href="#purchases" className="text-primary hover:underline">Purchases and Payment</a></li>
                <li><a href="#returnno" className="text-primary hover:underline">Return/Refund Policy</a></li>
                <li><a href="#prohibited" className="text-primary hover:underline">Prohibited Activities</a></li>
                <li><a href="#terms" className="text-primary hover:underline">Term and Termination</a></li>
                <li><a href="#modifications" className="text-primary hover:underline">Modifications and Interruptions</a></li>
                <li><a href="#law" className="text-primary hover:underline">Governing Law</a></li>
                <li><a href="#disputes" className="text-primary hover:underline">Dispute Resolution</a></li>
                <li><a href="#disclaimer" className="text-primary hover:underline">Disclaimer</a></li>
                <li><a href="#liability" className="text-primary hover:underline">Limitations of Liability</a></li>
                <li><a href="#indemnification" className="text-primary hover:underline">Indemnification</a></li>
                <li><a href="#contact" className="text-primary hover:underline">Contact Us</a></li>
              </ol>
            </div>

            {/* Section 1: Our Services */}
            <div id="services" className="mt-12">
              <h2 className="text-2xl font-semibold mb-4">1. Our Services</h2>
              <p className="text-foreground/90">
                The information provided when using the Services is not intended for distribution to or use by any person or entity in any jurisdiction or country where such distribution or use would be contrary to law or regulation or which would subject us to any registration requirement within such jurisdiction or country.
              </p>
              <p className="text-foreground/90 mt-4">
                Accordingly, those persons who choose to access the Services from other locations do so on their own initiative and are solely responsible for compliance with local laws, if and to the extent local laws are applicable.
              </p>
              
              <div className="mt-6 p-4 bg-muted/30 rounded-lg">
                <h3 className="text-lg font-medium mb-2">Our Services Include:</h3>
                <ul className="list-disc pl-6 space-y-1">
                  <li>Event management and ticketing platform for clubs</li>
                  <li>Club discovery and event browsing</li>
                  <li>Payment processing for event tickets</li>
                  <li>StagMatching - Companion matching service for events</li>
                  <li>User profiles and authentication</li>
                  <li>Notification and messaging services</li>
                </ul>
              </div>
            </div>

            {/* Section 1.1: StagMatching Service */}
            <div id="stagmatching-service" className="mt-12">
              <h2 className="text-2xl font-semibold mb-4">1.1 StagMatching Service</h2>
              <p className="text-foreground/90">
                StagMatching is a companion matching service that allows users to find and connect with other individuals for attending events together. This service is designed to enhance social experiences and help users find compatible companions for club events and other activities.
              </p>
              
              <h3 className="text-xl font-medium mt-6 mb-3">StagMatching Features</h3>
              <ul className="list-disc pl-6 space-y-2 mb-4">
                <li><strong>Companion Requests:</strong> Users can create requests to find companions for specific events or general social activities</li>
                <li><strong>Smart Matching:</strong> Our system suggests potential matches based on location preferences, event choices, and user settings</li>
                <li><strong>Messaging:</strong> Matched users can communicate through our secure in-app messaging system</li>
                <li><strong>Privacy Controls:</strong> Users can control who can see their profile and manage their matching preferences</li>
                <li><strong>Location Services:</strong> Optional location sharing for better matching based on geographical preferences</li>
              </ul>
              
              <h3 className="text-xl font-medium mt-6 mb-3">StagMatching Terms</h3>
              <ul className="list-disc pl-6 space-y-2 mb-4">
                <li>Users must be at least 18 years old to use the StagMatching service</li>
                <li>Users are responsible for verifying the identity and intentions of their matches</li>
                <li>All interactions through StagMatching must be respectful and appropriate</li>
                <li>Users must not share personal contact information outside of the platform until they feel comfortable doing so</li>
                <li>Stag It is not responsible for the quality of matches or interactions between users</li>
                <li>Users must report any inappropriate behavior or safety concerns immediately</li>
                <li>Stag It reserves the right to suspend or terminate user accounts for violating these terms</li>
              </ul>
              
              <h3 className="text-xl font-medium mt-6 mb-3">Safety Guidelines</h3>
              <div className="bg-muted/30 p-4 rounded-lg">
                <p className="text-foreground/90 mb-3">For your safety when using StagMatching:</p>
                <ul className="list-disc pl-6 space-y-1">
                  <li>Meet in public places for the first time</li>
                  <li>Inform friends or family about your plans</li>
                  <li>Trust your instincts and report suspicious behavior</li>
                  <li>Never share financial information with other users</li>
                  <li>Use the blocking feature if you feel uncomfortable</li>
                </ul>
              </div>
              
              <h3 className="text-xl font-medium mt-6 mb-3">Prohibited Activities</h3>
              <p className="text-foreground/90 mb-3">The following activities are strictly prohibited in the StagMatching service:</p>
              <ul className="list-disc pl-6 space-y-2">
                <li>Creating fake profiles or misrepresenting your identity</li>
                <li>Harassment, bullying, or threatening behavior</li>
                <li>Solicitation of money or financial information</li>
                <li>Sharing explicit or inappropriate content</li>
                <li>Using the service for commercial purposes</li>
                <li>Discrimination based on race, religion, gender, or other protected characteristics</li>
                <li>Stalking or obsessive behavior towards other users</li>
              </ul>
            </div>

            {/* Section 2: Intellectual Property Rights */}
            <div id="ip" className="mt-12">
              <h2 className="text-2xl font-semibold mb-4">2. Intellectual Property Rights</h2>
              <h3 className="text-xl font-medium mb-2">Our intellectual property</h3>
              <p className="text-foreground/90">
                We are the owner or the licensee of all intellectual property rights in our Services, including all source code, databases, functionality, software, website designs, audio, video, text, photographs, and graphics in the Services (collectively, the 'Content'), as well as the trademarks, service marks, and logos contained therein (the 'Marks').
              </p>
              <p className="text-foreground/90 mt-4">
                Our Content and Marks are protected by copyright and trademark laws (and various other intellectual property rights and unfair competition laws) and treaties around the world.
              </p>
              
              <h3 className="text-xl font-medium mt-6 mb-2">Your use of our Services</h3>
              <p className="text-foreground/90">
                Subject to your compliance with these Legal Terms, we grant you a non-exclusive, non-transferable, revocable license to access the Services and to download or print a copy of any portion of the Content for your personal, non-commercial use.
              </p>
            </div>

            {/* Section 3: User Representations */}
            <div id="userreps" className="mt-12">
              <h2 className="text-2xl font-semibold mb-4">3. User Representations</h2>
              <p className="text-foreground/90">
                By using the Services, you represent and warrant that:
              </p>
              <ol className="list-decimal pl-6 mt-2 space-y-2">
                <li>All registration information you submit will be true, accurate, current, and complete</li>
                <li>You will maintain the accuracy of such information and promptly update such registration information as necessary</li>
                <li>You have the legal capacity and you agree to comply with these Legal Terms</li>
                <li>You are not a minor in the jurisdiction in which you reside</li>
                <li>You will not access the Services through automated or non-human means</li>
                <li>You will not use the Services for any illegal or unauthorized purpose</li>
                <li>Your use of the Services will not violate any applicable law or regulation</li>
              </ol>
              
              {/* Section 4: User Registration */}
              <div id="userreg" className="mt-12">
                <h2 className="text-2xl font-semibold mb-4">4. User Registration</h2>
                <p className="text-foreground/90">
                  You may be required to register to use the Services. You agree to keep your password confidential and will be responsible for all use of your account and password. We reserve the right to remove, reclaim, or change a username you select if we determine, in our sole discretion, that such username is inappropriate, obscene, or otherwise objectionable.
                </p>
              </div>

              {/* Section 5: Purchases and Payment */}
              <div id="purchases" className="mt-12">
                <h2 className="text-2xl font-semibold mb-4">5. Purchases and Payment</h2>
                <p className="text-foreground/90">
                  We accept the following forms of payment:
                </p>
                <ul className="list-disc pl-6 mt-2 space-y-1">
                  <li>PayPal</li>
                  <li>PhonePe</li>
                  <li>PayTM</li>
                </ul>
                <p className="text-foreground/90 mt-4">
                  You agree to provide current, complete, and accurate purchase and account information for all purchases made via the Services. You further agree to promptly update account and payment information, including email address, payment method, and payment card expiration date, so that we can complete your transactions and contact you as needed.
                </p>
                <p className="text-foreground/90 mt-4">
                  We reserve the right to refuse any order placed through the Services. We may, in our sole discretion, limit or cancel quantities purchased per person, per household, or per order.
                </p>
              </div>

              {/* Section 6: Return/Refund Policy */}
              <div id="returnno" className="mt-12">
                <h2 className="text-2xl font-semibold mb-4">6. Return/Refund Policy</h2>
                <p className="text-foreground/90">
                  All sales are final and no refund will be issued.
                </p>
              </div>

              {/* Section 7: Prohibited Activities */}
              <div id="prohibited" className="mt-12">
                <h2 className="text-2xl font-semibold mb-4">7. Prohibited Activities</h2>
                <p className="text-foreground/90">
                  You may not access or use the Services for any purpose other than that for which we make the Services available. Prohibited activities include, but are not limited to:
                </p>
                <ul className="list-disc pl-6 mt-2 space-y-2">
                  <li>Systematically retrieving data to create a collection, compilation, database, or directory</li>
                  <li>Tricking, defrauding, or misleading us and other users</li>
                  <li>Circumventing, disabling, or otherwise interfering with security-related features</li>
                  <li>Disparaging, tarnishing, or otherwise harming us and/or the Services</li>
                  <li>Using any information obtained from the Services to harass, abuse, or harm another person</li>
                  <li>Making improper use of our support services or submitting false reports</li>
                  <li>Using the Services in a manner inconsistent with applicable laws</li>
                  <li>Engaging in unauthorized framing of or linking to the Services</li>
                  <li>Uploading or transmitting viruses, Trojan horses, or other harmful material</li>
                  <li>Engaging in any automated use of the system</li>
                  <li>Using the Services for any unauthorized advertising or solicitation</li>
                  <li>Harassing, annoying, intimidating, or threatening our employees or agents</li>
                </ul>
              </div>

              {/* Section 8: Term and Termination */}
              <div id="terms" className="mt-12">
                <h2 className="text-2xl font-semibold mb-4">8. Term and Termination</h2>
                <p className="text-foreground/90">
                  These Legal Terms shall remain in full force and effect while you use the Services. Without limiting any other provision of these Legal Terms, we reserve the right to, in our sole discretion and without notice or liability, deny access to and use of the Services (including blocking certain IP addresses), to any person for any reason or for no reason, including without limitation for breach of any representation, warranty, or covenant contained in these Legal Terms or of any applicable law or regulation.
                </p>
                <p className="text-foreground/90 mt-4">
                  If we terminate or suspend your account for any reason, you are prohibited from registering and creating a new account under your name, a fake or borrowed name, or the name of any third party, even if you may be acting on behalf of the third party.
                </p>
              </div>

              {/* Section 9: Modifications and Interruptions */}
              <div id="modifications" className="mt-12">
                <h2 className="text-2xl font-semibold mb-4">9. Modifications and Interruptions</h2>
                <p className="text-foreground/90">
                  We reserve the right to change, modify, or remove the contents of the Services at any time or for any reason at our sole discretion without notice. However, we have no obligation to update any information on our Services.
                </p>
                <p className="text-foreground/90 mt-4">
                  We cannot guarantee the Services will be available at all times. We may experience hardware, software, or other problems or need to perform maintenance related to the Services, resulting in interruptions, delays, or errors. We reserve the right to change, revise, update, suspend, discontinue, or otherwise modify the Services at any time or for any reason without notice to you.
                </p>
              </div>

              {/* Section 10: Governing Law */}
              <div id="law" className="mt-12">
                <h2 className="text-2xl font-semibold mb-4">10. Governing Law</h2>
                <p className="text-foreground/90">
                  These Legal Terms and your use of the Services are governed by and construed in accordance with the laws of India. You agree to submit to the exclusive jurisdiction of the courts located in India for the resolution of any disputes.
                </p>
              </div>

              {/* Section 11: Dispute Resolution */}
              <div id="disputes" className="mt-12">
                <h2 className="text-2xl font-semibold mb-4">11. Dispute Resolution</h2>
                <p className="text-foreground/90">
                  Any dispute arising from these Legal Terms and your use of the Services will be resolved as follows:
                </p>
                <ol className="list-decimal pl-6 mt-2 space-y-2">
                  <li><strong>Informal Negotiations:</strong> The parties agree to first attempt to resolve any dispute, claim, or controversy arising out of or relating to these Legal Terms by informal negotiations between the parties.</li>
                  <li><strong>Binding Arbitration:</strong> If the parties are unable to resolve the dispute through informal negotiations, the dispute shall be finally and exclusively resolved by binding arbitration in India, under the Arbitration and Conciliation Act, 1996.</li>
                  <li><strong>Restrictions:</strong> The parties agree that any arbitration shall be limited to the dispute between the parties individually. There is no right or authority for any dispute to be brought in a purported representative capacity.</li>
                  <li><strong>Exceptions to Informal Negotiations and Arbitration:</strong> The parties agree that the following disputes are not subject to the above provisions concerning informal negotiations and binding arbitration: (a) any disputes seeking to enforce or protect intellectual property rights, and (b) any claim for injunctive relief.</li>
                </ol>
              </div>

              {/* Section 12: Disclaimer */}
              <div id="disclaimer" className="mt-12">
                <h2 className="text-2xl font-semibold mb-4">12. Disclaimer</h2>
                <p className="text-foreground/90">
                  THE SERVICES ARE PROVIDED ON AN AS-IS AND AS-AVAILABLE BASIS. YOU AGREE THAT YOUR USE OF THE SERVICES WILL BE AT YOUR SOLE RISK. TO THE FULLEST EXTENT PERMITTED BY LAW, WE DISCLAIM ALL WARRANTIES, EXPRESS OR IMPLIED, IN CONNECTION WITH THE SERVICES AND YOUR USE THEREOF, INCLUDING, WITHOUT LIMITATION, THE IMPLIED WARRANTIES OF MERCHANTABILITY, FITNESS FOR A PARTICULAR PURPOSE, AND NON-INFRINGEMENT.
                </p>
                <p className="text-foreground/90 mt-4">
                  WE MAKE NO WARRANTIES OR REPRESENTATIONS ABOUT THE ACCURACY OR COMPLETENESS OF THE SERVICES' CONTENT OR THE CONTENT OF ANY WEBSITES LINKED TO THE SERVICES AND WE WILL ASSUME NO LIABILITY OR RESPONSIBILITY FOR ANY (1) ERRORS, MISTAKES, OR INACCURACIES OF CONTENT AND MATERIALS, (2) PERSONAL INJURY OR PROPERTY DAMAGE, OF ANY NATURE WHATSOEVER, RESULTING FROM YOUR ACCESS TO AND USE OF THE SERVICES, (3) ANY UNAUTHORIZED ACCESS TO OR USE OF OUR SECURE SERVERS AND/OR ANY AND ALL PERSONAL INFORMATION AND/OR FINANCIAL INFORMATION STORED THEREIN, (4) ANY INTERRUPTION OR CESSATION OF TRANSMISSION TO OR FROM THE SERVICES, (5) ANY BUGS, VIRUSES, TROJAN HORSES, OR THE LIKE WHICH MAY BE TRANSMITTED TO OR THROUGH THE SERVICES BY ANY THIRD PARTY, AND/OR (6) ANY ERRORS OR OMISSIONS IN ANY CONTENT AND MATERIALS OR FOR ANY LOSS OR DAMAGE OF ANY KIND INCURRED AS A RESULT OF THE USE OF ANY CONTENT POSTED, TRANSMITTED, OR OTHERWISE MADE AVAILABLE VIA THE SERVICES.
                </p>
              </div>

              {/* Section 13: Limitations of Liability */}
              <div id="liability" className="mt-12">
                <h2 className="text-2xl font-semibold mb-4">13. Limitations of Liability</h2>
                <p className="text-foreground/90">
                  IN NO EVENT WILL WE OR OUR DIRECTORS, EMPLOYEES, OR AGENTS BE LIABLE TO YOU OR ANY THIRD PARTY FOR ANY DIRECT, INDIRECT, CONSEQUENTIAL, EXEMPLARY, INCIDENTAL, SPECIAL, OR PUNITIVE DAMAGES, INCLUDING LOST PROFIT, LOST REVENUE, LOSS OF DATA, OR OTHER DAMAGES ARISING FROM YOUR USE OF THE SERVICES, EVEN IF WE HAVE BEEN ADVISED OF THE POSSIBILITY OF SUCH DAMAGES.
                </p>
                <p className="text-foreground/90 mt-4">
                  NOTWITHSTANDING ANYTHING TO THE CONTRARY CONTAINED HEREIN, OUR LIABILITY TO YOU FOR ANY CAUSE WHATSOEVER AND REGARDLESS OF THE FORM OF THE ACTION, WILL AT ALL TIMES BE LIMITED TO THE AMOUNT PAID, IF ANY, BY YOU TO US DURING THE SIX (6) MONTH PERIOD PRIOR TO ANY CAUSE OF ACTION ARISING.
                </p>
              </div>

              {/* Section 14: Indemnification */}
              <div id="indemnification" className="mt-12">
                <h2 className="text-2xl font-semibold mb-4">14. Indemnification</h2>
                <p className="text-foreground/90">
                  You agree to defend, indemnify, and hold us harmless, including our subsidiaries, affiliates, and all of our respective officers, agents, partners, and employees, from and against any loss, damage, liability, claim, or demand, including reasonable attorneys' fees and expenses, made by any third party due to or arising out of: (1) your Contributions; (2) use of the Services; (3) breach of these Legal Terms; (4) any breach of your representations and warranties set forth in these Legal Terms; (5) your violation of the rights of a third party, including but not limited to intellectual property rights; or (6) any overt harmful act toward any other user of the Services with whom you connected via the Services.
                </p>
                <p className="text-foreground/90 mt-4">
                  Notwithstanding the foregoing, we reserve the right, at your expense, to assume the exclusive defense and control of any matter for which you are required to indemnify us, and you agree to cooperate, at your expense, with our defense of such claims. We will use reasonable efforts to notify you of any such claim, action, or proceeding which is subject to this indemnification upon becoming aware of it.
                </p>
              </div>

              {/* Section 15: Contact Us */}
              <div id="contact" className="mt-12">
                <h2 className="text-2xl font-semibold mb-4">15. Contact Us</h2>
                <p className="text-foreground/90">
                  In order to resolve a complaint regarding the Services or to receive further information regarding use of the Services, please contact us at:
                </p>
                <div className="mt-4 p-4 bg-muted/30 rounded-lg">
                  <p className="font-medium">Stag It</p>
                  <p className="mt-2">
                    Charoda, Bhilai<br />
                    Chhattisgarh 490025<br />
                    India
                  </p>
                  <p className="mt-2">
                    <strong>Email:</strong> nikhil24112003@gmail.com<br />
                    <strong>Phone:</strong> +91 7999121826
                  </p>
                  <p className="mt-4 text-sm text-foreground/70">
                    These terms of use were last updated on September 05, 2025.
                  </p>
                </div>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
