import { html } from './html.js';

export const contentView = html`<div id="about" class="after">
    <section class="founders">
      <figure class="founder-photo">
        <img
          src="${import.meta.env.BASE_URL}images/founders.webp"
          alt="Position Xero co-founders Ronnie James Botes and Keegan Shane Haumann"
          width="1000"
          height="1250"
          loading="lazy"
          decoding="async"
        />
        <figcaption>RONNIE JAMES BOTES &amp; KEEGAN SHANE HAUMANN, CO-FOUNDERS</figcaption>
      </figure>
      <div class="founder-copy">
        <div class="eyebrow accent">Who you’re working with</div>
        <h2>Founder-led, with open-book reporting</h2>
        <p>
          Position Xero is founder-led. Ronnie James Botes and Keegan Shane Haumann started it and
          still run it. We set this agency up so you see everything: every rand, every lead, every
          report. Day to day you work with the person who runs your service, and a founder stays
          close to the account.
        </p>
        <p>
          Our AI edge comes from our second company,
          <a class="text-link" href="https://cognexa.com">Cognexa</a>, where we build AI solutions
          for businesses. That’s why optimising for AI search (ChatGPT, Perplexity, Google AI
          Overviews) comes as standard here instead of as an add-on.
        </p>
        <aside class="audit-note">
          Don’t take our word for it. Audit us. Run positionxero.com through any SEO auditor right
          now. You’ll find the on-page work in top shape and a weak backlink grade. The domain is
          young, and link authority is the one thing in SEO you can’t buy or rush. We publish that
          anyway, because an agency that hides its weak spots would be the real red flag. Watch it
          climb.
        </aside>
        <p>
          Every step is written down before you sign:
          <a class="text-link" href="https://www.positionxero.com/blog/first-90-days"
            >here’s your first 90 days</a
          >.
        </p>
        <a class="text-link" href="https://www.positionxero.com/about">Our Full Story →</a>
        <a class="text-link" href="https://www.positionxero.com/contact">Work With Us →</a>
      </div>
    </section>
    <section>
      <div class="eyebrow accent">The problem</div>
      <h2>Where the leads go missing</h2>
      <div class="tail-grid">
        <article>
          <i>01</i>
          <h3>“Website looks great but doesn’t convert”</h3>
          <p>
            A site can look beautiful, cost a lot and still bring in no leads. We build pages
            engineered to turn visitors into booked calls.
          </p>
        </article>
        <article>
          <i>02</i>
          <h3>“Invisible on Google and AI search”</h3>
          <p>
            If you’re not on page 1, or in ChatGPT and Perplexity answers, your competitors are.
          </p>
        </article>
        <article>
          <i>03</i>
          <h3>“Running ads but not getting leads”</h3>
          <p>
            Clicks without conversions mean bad targeting, bad copy or a broken funnel. We fix each
            one.
          </p>
        </article>
      </div>
    </section>
    <section>
      <div class="eyebrow accent">What we do</div>
      <h2>The website and the search come first</h2>
      <p>
        Your leads land on your website and find it through search, so that’s where we start. Lead
        generation runs on both, and Google and Meta Ads add speed when you want leads sooner.
      </p>
      <div class="tail-grid">
        ${[
          [
            'Web development & landing pages',
            'Websites built in code and landing pages that load fast, say what you do in the first screen, and turn visitors into calls and form fills.',
            'web-design-south-africa',
          ],
          [
            'AI & traditional SEO',
            'Search work for Google results and the answers ChatGPT, Perplexity and Gemini give.',
            'seo',
          ],
          [
            'LLM SEO',
            'Optimise your brand to appear in AI-generated answers, so it’s the one the assistant recommends.',
            'seo',
          ],
          [
            'Something bigger',
            'Online stores, bigger or multi-location websites and immersive builds, priced on your brief.',
            'packages#more',
          ],
          [
            'Google Ads',
            'Search, Display, Shopping and YouTube for when you need leads sooner than SEO can bring them.',
            'packages#more',
          ],
          [
            'Meta Ads',
            'Facebook & Instagram campaigns that turn scrollers into qualified leads.',
            'packages#more',
          ],
        ]
          .map(
            ([t, d, l]) =>
              html`<article>
                <h3>${t}</h3>
                <p>${d}</p>
                <a class="text-link" href="https://www.positionxero.com/${l}">Explore →</a>
              </article>`,
          )
          .join('')}
      </div>
    </section>
    <section>
      <div class="eyebrow accent">Why Position Xero</div>
      <h2>Why businesses work with us</h2>
      <div class="tail-grid">
        <article>
          <h3>Measured in leads and revenue</h3>
          <p>
            We measure cost per lead, return on ad spend and revenue so every conversation starts
            with the numbers that affect your bottom line.
          </p>
        </article>
        <article>
          <h3>No lock-in contracts</h3>
          <p>
            Month-to-month agreements only. We earn your business every single month with results.
          </p>
        </article>
        <article>
          <h3>Full transparency</h3>
          <p>You see every rand spent and every decision we make, in plain-English reports.</p>
        </article>
      </div>
    </section>
    <section>
      <div class="eyebrow accent">Our process</div>
      <h2>Up and running in 3 steps</h2>
      <p>
        There’s no long onboarding. This is what happens between your first message and your site
        going live.
      </p>
      <div class="tail-grid">
        <article>
          <i>01</i>
          <h3>Say hello on WhatsApp</h3>
          <p>
            Tell us about your business and what you need. We point you to the package that fits, or
            price your brief if it’s bigger.
          </p>
        </article>
        <article>
          <i>02</i>
          <h3>Your plan, in writing</h3>
          <p>
            Pick a package, or for bigger work we write down what we’ll build, the price and the
            timeline before you sign.
          </p>
        </article>
        <article>
          <i>03</i>
          <h3>Live, then looked after</h3>
          <p>
            We build it, put it live and keep looking after it, with the changes, posts and reports
            your package includes.
          </p>
        </article>
      </div>
    </section>
    <section>
      <div class="eyebrow accent">Industries</div>
      <h2>Industries we serve</h2>
      <p>The kinds of businesses we already build for, from the sites on our work page.</p>
      <div class="tail-grid">
        ${[
          'Service businesses & trades',
          'Healthcare practices',
          'Online stores',
          'Industrial & engineering',
        ]
          .map((t) => html`<article><h3>${t}</h3></article>`)
          .join('')}
      </div>
    </section>
    <section>
      <div class="eyebrow accent">Markets</div>
      <h2>Where we work</h2>
      <p>
        We work with businesses across South Africa, and we’re based in Centurion. Everything
        happens online, over WhatsApp and video.
      </p>
      <div class="tail-grid">
        ${[
          ['SEO, South Africa', 'seo-south-africa'],
          ['Web developers, South Africa', 'web-design-south-africa'],
          ['Click-to-WhatsApp ads', 'packages#more'],
          ['Pretoria & Centurion', 'web-design-pretoria'],
          ['Johannesburg & East Rand', 'web-design-johannesburg'],
          ['AI SEO, South Africa', 'ai-seo-south-africa'],
        ]
          .map(
            ([t, l]) =>
              html`<article>
                <h3>${t}</h3>
                <a class="text-link" href="https://www.positionxero.com/${l}">See the page →</a>
              </article>`,
          )
          .join('')}
      </div>
    </section>
    <section>
      <div class="eyebrow accent">From the blog</div>
      <h2>Latest posts</h2>
      <p>Plain answers to the questions businesses ask before they spend on a website or SEO.</p>
      <div class="tail-grid">
        ${[
          [
            'Web Design',
            'Visitors but No Enquiries? Where to Look',
            'Your site gets visits and the phone stays quiet. Check who is arriving, how the page works on a phone, and whether enquiries are being counted.',
            'blog/website-visitors-no-enquiries',
            'blog-enquiries.webp',
          ],
          [
            'Guide',
            'What a Website Costs in South Africa',
            'Once-off quotes and monthly packages side by side, with sourced rand prices and the three-year totals.',
            'web-design-prices-south-africa',
            'blog-cost.webp',
          ],
          [
            'AI SEO',
            'What Is AI SEO? A Plain Guide',
            'What Google, OpenAI and Perplexity need, how to measure it, and what a South African business can do now.',
            'blog/what-is-ai-seo',
            'blog-ai-seo.webp',
          ],
        ]
          .map(
            ([category, t, description, l, image]) =>
              html`<article class="blog-card">
                <img
                  src="${import.meta.env.BASE_URL}images/${image}"
                  alt=""
                  width="700"
                  height="368"
                  loading="lazy"
                  decoding="async"
                />
                <div>
                  <span class="eyebrow">${category}</span>
                  <h3>${t}</h3>
                  <p>${description}</p>
                  <a class="text-link" href="https://www.positionxero.com/${l}">Read the guide →</a>
                </div>
              </article>`,
          )
          .join('')}
      </div>
    </section>
    <section class="outro">
      <h2>Your free website, built in code.</h2>
      <p>
        We build it free, then from R499 a month to host it and look after it. No contract. Bigger
        projects are priced on your brief.
      </p>
      <a class="pill" href="https://www.positionxero.com/packages">See the packages</a>
    </section>
  </div>
  <footer class="site-footer">
    <div class="footer-lead">
      <div>
        <div class="eyebrow accent">Ready when you are</div>
        <h2>Let’s get you more leads.</h2>
        <a class="pill" href="https://www.positionxero.com/contact">Work With Us →</a>
      </div>
      <strong aria-label="Position Xero">XERO</strong>
    </div>
    <div class="footer-links">
      <a class="brand" href="https://www.positionxero.com">POSITION XERO</a>
      <nav aria-label="Footer navigation">
        <a href="https://www.positionxero.com/packages">Packages</a
        ><a href="https://www.positionxero.com/blog/">Blog</a
        ><a href="https://www.positionxero.com/work">Work</a
        ><a href="https://www.positionxero.com/contact">Contact</a>
      </nav>
      <p>© 2026 POSITION XERO · CENTURION, GAUTENG, SOUTH AFRICA</p>
    </div>
  </footer> `;
