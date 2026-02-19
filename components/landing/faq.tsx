import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion"

const faqs = [
  {
    q: "What is Stag-it?",
    a: "Stag-it is an event-first dating platform where you meet people through real parties, pub nights, college events, concerts, and socials — so connections feel natural, not forced.",
  },
  {
    q: "Is it 1-on-1 dating or group dating?",
    a: "1-on-1. Stag-it is built for one-to-one matching and private chats. Events are the context — you’re still matching with a single person.",
  },
  {
    q: "How does matching through events work?",
    a: "You create a profile, explore events, and get matched with people who are going to the same vibe. If it feels right, you can chat and decide to meet at the event.",
  },
  {
    q: "Do I need to buy a ticket to match?",
    a: "Not always. Some events may require tickets, some may be free, and some may have club entry rules. You’ll see the details on the event page.",
  },
  {
    q: "Is Stag-it safe?",
    a: "We include safety controls like blocking/reporting, private chat, and verification features. Always meet in public places and follow smart safety practices.",
  },
  {
    q: "How does signup work?",
    a: "You can sign up using email OTP verification, or continue with Google. OTP helps confirm the email is yours and reduces fake accounts.",
  },
  {
    q: "Why isn’t Stag-it on the Play Store yet?",
    a: "We’re rolling out early access first. For now, you can download the official Android APK from our website. Play Store release is coming soon.",
  },
  {
    q: "How do I install the APK safely?",
    a: "Download the APK from our /download page, open it on Android, and allow installation if prompted. Android may show a warning because it’s not from the Play Store — that’s expected during early access.",
  },
  {
    q: "Is iOS available?",
    a: "Not yet. iOS support is planned — we’ll announce it as soon as it’s live.",
  },
]

export default function FaqSection() {
  return (
    <section className="py-20 bg-gradient-to-b from-slate-950 via-black to-slate-900 text-white">
      <div className="mx-auto max-w-4xl px-6">
        <div className="text-center">
          <h2 className="text-3xl sm:text-4xl font-extrabold tracking-tight">FAQ</h2>
          <p className="mt-3 text-slate-300">Quick answers to the most common questions.</p>
        </div>

        <div className="mt-10 rounded-3xl border border-white/10 bg-white/5 backdrop-blur-xl p-6 sm:p-8">
          <Accordion type="single" collapsible className="w-full">
            {faqs.map((item, idx) => (
              <AccordionItem key={idx} value={`item-${idx}`} className="border-white/10">
                <AccordionTrigger className="text-left text-white hover:no-underline">
                  {item.q}
                </AccordionTrigger>
                <AccordionContent className="text-slate-300 leading-relaxed">
                  {item.a}
                </AccordionContent>
              </AccordionItem>
            ))}
          </Accordion>
        </div>
      </div>
    </section>
  )
}
