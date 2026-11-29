import type { Metadata } from "next"
import Image from "next/image"
import type { ReactNode } from "react"
import { ACHIEVEMENT_STORAGE_KEY } from "@/lib/achievements/storage"
import { SSH_VISITOR_TOKEN_KEY } from "@/lib/achievements/ssh-config"
import { PRIVACY_PREFERENCES_DAYS, PRIVACY_PREFERENCES_KEY } from "@/lib/privacy-preferences"
import { LEGACY_SEALY_MODE_STORAGE_KEY, SEALY_COMPANION_STORAGE_KEY, SEALY_REVEAL_STORAGE_KEY, THEME_STORAGE_KEY } from "@/lib/sealy-mode-preferences"

export const metadata: Metadata = {
  title: "Privacy policy",
  description: "How whoisxander.dev handles personal data on the website and SSH portfolio.",
}

const linkClass = "font-medium text-primary-ink underline underline-offset-4 hover:text-foreground"

const browserStorageEntries = [
  {
    name: "Theme preference",
    keys: [THEME_STORAGE_KEY],
    purpose: "Remembers your appearance settings.",
    retention: "Until replaced or cleared from your browser.",
  },
  {
    name: "Contact form cooldown",
    keys: ["contact:lastSent"],
    purpose: "Shows how long to wait before sending another message. The usual cooldown is five minutes.",
    retention: "Cleared when the cooldown ends if the form is open, or when you next load it.",
  },
  {
    name: "Privacy choices",
    keys: [PRIVACY_PREFERENCES_KEY],
    purpose: "Remembers which optional features you allow.",
    retention: `Choices expire after ${PRIVACY_PREFERENCES_DAYS} days. The expired record stays until replaced or cleared.`,
  },
  {
    name: "Achievement progress",
    keys: [ACHIEVEMENT_STORAGE_KEY],
    purpose: "Records your progress and unlocked achievements.",
    retention: "Until achievement consent expires or is withdrawn.",
  },
  {
    name: "Sealy Mode preferences",
    keys: [SEALY_COMPANION_STORAGE_KEY, SEALY_REVEAL_STORAGE_KEY, LEGACY_SEALY_MODE_STORAGE_KEY],
    purpose: "Remembers Sealy Mode rewards and settings.",
    retention: "Until achievement consent expires or is withdrawn.",
  },
  {
    name: "SSH visitor identifier",
    keys: [SSH_VISITOR_TOKEN_KEY],
    purpose: "Matches an SSH visit to this browser for achievement tracking.",
    retention: "Until SSH matching consent expires or is withdrawn.",
  },
]

function PolicySection({ heading, id, children }: { heading: string; id?: string; children: ReactNode }) {
  return (
    <section id={id} className="scroll-mt-20 space-y-3 text-base leading-relaxed text-foreground/85">
      <h2 className="font-display text-2xl font-semibold text-foreground">{heading}</h2>
      {children}
    </section>
  )
}

export default function PrivacyPage() {
  return (
    <article className="mx-auto max-w-2xl px-6 pt-28 pb-20 sm:pt-32 sm:pb-24">
      <header className="mb-10 space-y-4 sm:mb-12">
        <h1 className="font-display text-5xl font-bold tracking-tight sm:text-6xl">
          Privacy policy
        </h1>
        <p className="max-w-xl text-lg leading-relaxed text-foreground/85">
          What happens to your data when you visit whoisxander.dev, connect over SSH, or send me a message.
        </p>
        <p className="text-sm text-foreground/70">
          Updated <time dateTime="2026-11-29">29 November 2026</time>
        </p>
      </header>

      <div className="space-y-9 sm:space-y-10">
        <PolicySection heading="Who runs this site">
          <p>
            Hi, I’m Xander Lauwens. I’m based in Belgium, and I’m responsible for the personal data
            the web and SSH versions of my portfolio collect. If you have a privacy question or
            request, email me at{" "}
            <a className={linkClass} href="mailto:contact@whoisxander.dev">contact@whoisxander.dev</a>.
          </p>
        </PolicySection>

        <PolicySection heading="When you get in touch">
          <p>
            To send a message through the form, you’ll need to give me your name and email address.
            I receive those details and your message in Discord. If you email me directly, I get
            your address and whatever you include in the email.
          </p>
          <p>
            I use those details to reply and follow up. For general messages, I rely on my
            legitimate interest in answering people who get in touch. If you ask me for a quote
            or proposal, I use the details I need to put it together before we agree to work together.
          </p>
        </PolicySection>

        <PolicySection heading="Site security">
          <p>
            My server receives connection details such as your IP address to serve pages and limit
            repeat form submissions. The homepage loads Cloudflare Turnstile. When you hit Send,
            Turnstile checks browser and connection signals for signs of automation, and my server
            verifies the resulting token with Cloudflare. I rely on my legitimate interest in
            keeping the site available and preventing spam.{" "}
            <a className={linkClass} href="https://www.cloudflare.com/turnstile-privacy-policy/" target="_blank" rel="noopener noreferrer">
              Turnstile privacy information
            </a>
          </p>
        </PolicySection>

        <PolicySection heading="Browser storage and privacy choices" id="browser-storage">
          <p>
            This site uses local storage on whoisxander.dev. You can clear these entries through
            your browser’s site settings.
          </p>
          <p>
            You can opt into achievement progress on its own or also allow SSH matching. Where
            these features involve personal data, I rely on your consent under Article 6(1)(a) of
            the GDPR. You can browse the portfolio and connect over SSH with both features turned off.
          </p>
          <table className="w-full table-fixed border-collapse text-left text-sm leading-relaxed">
            <thead className="border-y border-border text-foreground">
              <tr>
                <th scope="col" className="w-[36%] py-2 pr-2 font-semibold sm:pr-4">Storage</th>
                <th scope="col" className="py-2 pr-2 font-semibold sm:pr-4">Purpose</th>
                <th scope="col" className="py-2 font-semibold">Retention</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border border-b border-border">
              {browserStorageEntries.map(({ name, keys, purpose, retention }) => (
                <tr key={name} className="align-top">
                  <th scope="row" className="py-2.5 pr-2 font-medium text-foreground sm:pr-4">
                    {name}
                    {keys.map(key => <code key={key} className="block break-all text-xs font-normal text-foreground/75">{key}</code>)}
                  </th>
                  <td className="py-2.5 pr-2 sm:pr-4">{purpose}</td>
                  <td className="py-2.5">{retention}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <p>
            You can change or withdraw consent at any time through <strong>Privacy settings</strong> in the footer.
            Any lawful processing that took place with your consent before you withdrew it remains lawful.
            Turning off achievements deletes your saved progress and Sealy Mode settings from this
            browser. Turning off SSH matching removes the identifier and its matching data from this
            browser. When consent expires, the site clears the relevant entries while it’s open or
            the next time you visit.
          </p>
        </PolicySection>

        <PolicySection heading="SSH portfolio">
          <p>
            When you connect to the terminal portfolio at term.whoisxander.dev, the SSH app logs
            your IP address and source port, the username and terminal type your SSH client sends,
            and when the session starts and ends. It also records how long the session lasts. I use
            these logs based on my legitimate interest in troubleshooting connection problems and
            preventing abuse. The deployment is set up to clear the app’s logs when I redeploy it.
          </p>
          <p>
            If you allow SSH achievement matching, the site saves a random identifier under{" "}
            <code className="break-all text-sm">{SSH_VISITOR_TOKEN_KEY}</code> and uses it as the
            username in the copied SSH command. The website sends the identifier to my server to
            check whether you connected. If you use that command, the session log records the
            username as “achievement visitor”. For interactive sessions, the app saves a hash of
            the identifier and the connection time in the portfolio database to award an achievement
            for the visit. The site deletes records older than 24 hours on its next database cleanup.
            With matching off, Copy gives you the plain SSH command.
          </p>
        </PolicySection>

        <PolicySection heading="Where your data goes">
          <p>
            The site’s hosting infrastructure handles page requests, and email providers handle
            any messages we exchange by email. The site can also show artwork and live activity
            from GitHub, Discord, and Spotify. When your browser fetches those assets, it shares
            connection details with the service providing them.
          </p>
          <p>
            Cloudflare and Discord may process personal data outside the European Economic Area,
            including in the United States. Their terms describe safeguards such as the EU–U.S.
            Data Privacy Framework and standard contractual clauses where applicable. You can email
            me for more information or a copy of the applicable safeguards.{" "}
            <a className={linkClass} href="https://www.cloudflare.com/cloudflare-customer-dpa/" target="_blank" rel="noopener noreferrer">
              Cloudflare’s data processing terms
            </a>
            {" · "}
            <a className={linkClass} href="https://discord.com/privacy" target="_blank" rel="noopener noreferrer">
              Discord’s privacy policy
            </a>
          </p>
        </PolicySection>

        <PolicySection heading="How long I keep messages">
          <p>
            I review enquiries once a month. I delete routine messages, including copies in Discord,
            once the enquiry has been closed for at least 90 days. I keep relevant records longer
            if I need them for an ongoing project or a legal obligation.
          </p>
        </PolicySection>

        <PolicySection heading="Your privacy rights">
          <p>
            You can ask me for a copy of your personal data, ask me to correct or delete it, or ask
            me to limit how I use it. You can also object when I rely on legitimate interests and
            request data portability where it applies. To make a request, email me at{" "}
            <a className={linkClass} href="mailto:contact@whoisxander.dev">contact@whoisxander.dev</a>.
            You can also complain to the data protection authority where you live or work,
            including the{" "}
            <a
              className={linkClass}
              href="https://www.dataprotectionauthority.be/citizen/actions/lodge-a-complaint"
              target="_blank"
              rel="noopener noreferrer"
            >
              Belgian Data Protection Authority
            </a>.
          </p>
        </PolicySection>
      </div>

      <figure className="mt-12 flex items-center gap-5 border-t border-border pt-8 sm:mt-14 sm:gap-6">
        <div className="relative size-24 shrink-0 overflow-hidden rounded-sm border border-border sm:size-28">
          <Image
            src="/pixel.jpg"
            alt="Pixel looking straight at the camera with a tiny bit of tongue showing"
            fill
            sizes="(min-width: 640px) 196px, 168px"
            className="origin-[52%_45%] scale-[1.75] object-cover object-top"
          />
        </div>
        <figcaption>
          <p className="font-display text-xl font-semibold">Pixel</p>
          <p className="mt-0.5 text-sm font-medium text-primary-ink">Chief Legal Officer</p>
          <p className="mt-2 text-sm leading-relaxed text-foreground/80">
            <q>I read the whole thing. My fee is two treats.</q>
          </p>
        </figcaption>
      </figure>
    </article>
  )
}
