import { html } from './html.js';
import { projects } from './content.js';
import { word } from './art.js';

export const sceneViews = html`
  <section id="demand" class="scene hero">
    <div class="sticky">
      <div class="wordmark">${word}</div>
      <div class="intro-copy">
        <div class="eyebrow rule">Specialists in</div>
        <h1>Web design<br /><em>and SEO.</em></h1>
        <p>Websites that bring in enquiries, and search work that gets you found.</p>
        <a class="pill intro-link" href="https://www.positionxero.com/packages">See the packages</a>
      </div>
      <aside class="news">
        <h3>News</h3>
        <a href="https://www.positionxero.com/blog/local-or-national-seo"
          ><small>2026 12.16</small>Local SEO or national SEO: which does your business need?</a
        ><a href="https://www.positionxero.com/blog/does-blogging-help-seo"
          ><small>2026 12.09</small>Does blogging still help SEO for a small business?</a
        ><a href="https://www.positionxero.com/blog/pay-monthly-website-south-africa"
          ><small>2026 12.08</small>Paying for your website monthly: what to check before you
          sign</a
        >
      </aside>
      <div class="scroll-hint">Scroll to explore<span></span></div>
      <div class="demand-copy">
        <h2>Web design and SEO<br /><em>for South African businesses</em></h2>
        <p>
          For South African service businesses: websites that turn visitors into enquiries, and SEO
          that gets you found on Google and in AI answers. Ads for leads sooner.
        </p>
        <div class="service-tags">
          <span>Web development</span><span>Search & AI visibility</span><span>Lead systems</span>
        </div>
        <p>
          Position zero is the answer above the answers: the snippet Google reads out, the source
          ChatGPT names.
        </p>
        <a class="pill" href="https://www.positionxero.com/packages"
          >Your website built free: see the packages</a
        >
      </div>
      <div class="stakes-copy">
        <span>Right now, someone within 16 km of you is searching for exactly what you do.</span>
        <span>They’ll call whoever looks like the answer.</span>
        <span>Today that’s an ad, a map pin, and increasingly a sentence an AI wrote about your competitor.</span>
        <small>POSITION ZERO IS WHERE THAT DECISION GETS MADE</small>
      </div>
    </div>
  </section>
  <section id="proof" class="scene proof">
    <div class="sticky">
      <div class="scene-wash" aria-hidden="true"></div>
      <div class="carousel">
        ${projects
          .map(
            (project, index) => html`
              <div class="project-card" data-index="${index}">
                <img
                  src="${import.meta.env.BASE_URL}images/${project.image}.webp"
                  alt="${project.name} website preview"
                  loading="lazy"
                  decoding="async"
                  width="1600"
                  height="900"
                />
              </div>
            `,
          )
          .join('')}
      </div>
      <div class="proof-copy">
        <a class="eyebrow" href="https://www.positionxero.com/work">Selected work ↗</a>
        <div class="proof-kind"><strong></strong><span></span></div>
        <h2><a class="project-link" href="https://www.positionxero.com/work"></a></h2>
        <p></p>
        <div class="chips"></div>
      </div>
    </div>
  </section>
  <section id="position" class="scene light position">
    <div class="sticky">
      <div class="light-inner">
        <h2>POSITION ZERO</h2>
        <div class="position-list">
          <div><i>03</i><strong>Every enquiry is tracked.</strong></div>
          <div><i>02</i><strong>Reports show cost per lead.</strong></div>
          <div><i>01</i><strong>We judge the work by enquiries.</strong></div>
        </div>
        <p>
          Position zero is the answer above the answers. That’s where we put service businesses.
        </p>
      </div>
    </div>
  </section>
  <section id="calculator" class="scene light calculator">
    <div class="sticky">
      <div class="calc">
        <div class="eyebrow accent">Free tool</div>
        <h2>How much revenue are<br />missed leads costing you?</h2>
        <p class="calc-intro">Set your own three numbers to see what a month of qualified leads would be worth to your business.</p>
        <label
          >What’s a new customer worth to you?<strong id="value0">R2,500</strong
          ><input type="range" min="250" max="20000" step="250" value="2500" id="range0" /><span
            ><b>R250</b><b>R20,000+</b></span
          ></label
        >
        <label
          >How many qualified leads a month?<strong id="value1">30</strong
          ><input type="range" min="5" max="100" step="1" value="30" id="range1" /><span
            ><b>5</b><b>100</b></span
          ></label
        >
        <label
          >What share of those do you close?<strong id="value2">15%</strong
          ><input type="range" min="1" max="50" step="1" value="15" id="range2" /><span
            ><b>1%</b><b>50%</b></span
          ></label
        >
        <div class="result">
          <strong id="year"></strong> /year
          <div>in revenue at the numbers you entered</div>
          <small id="monthly"></small>
        </div>
        <p class="disclaimer">
          This is arithmetic on the three numbers you set above (customer value × leads × close
          rate), not a projection of what we would deliver. If you don’t know your close rate yet,
          that’s the first thing worth measuring. See
          <a href="https://www.positionxero.com/blog">how to count your enquiries</a> for realistic
          starting inputs.
        </p>
        <a class="text-link" href="https://wa.me/27662412155">Talk through your numbers →</a>
      </div>
    </div>
  </section>
  <section id="method" class="scene light method">
    <div class="sticky">
      <div class="light-inner">
        <h2>THE FIRST 90 DAYS</h2>
        <div class="steps">
          <article>
            <i>01 / AUDIT</i>
            <p>
              We pull your search visibility, your ad accounts and the places your enquiries leak.
              You keep the findings whether you hire us or not.
            </p>
          </article>
          <article>
            <i>02 / BUILD</i>
            <p>
              Tracking, landing pages and campaigns live by week four. You approve every rand before
              it spends.
            </p>
          </article>
          <article>
            <i>03 / COMPOUND</i>
            <p>
              Search and AI visibility build behind the site and keep adding up. Ads can bring leads
              in sooner while they do.
            </p>
          </article>
        </div>
        <p>Written down before you sign. No twelve-month lock-in.</p>
      </div>
    </div>
  </section>
  <section id="services" class="scene services">
    <div class="sticky">
      <div class="service-visual" aria-hidden="true">
        <img
          src="${import.meta.env.BASE_URL}images/service-web.webp"
          alt=""
          width="1600"
          height="900"
        />
        <img
          class="search-image"
          src="${import.meta.env.BASE_URL}images/service-search.webp"
          alt=""
          width="1600"
          height="900"
        />
      </div>
      <div class="service-frame" data-frame="0">
        <div class="eyebrow">01 / WEB DEVELOPMENT</div>
        <h2>Websites built for leads</h2>
        <p>
          Websites and landing pages we design and build in code: quick to load, clear in the first
          screen, and set up so every call and form fill is tracked. No WordPress, and no plugin
          stack to keep patched.
        </p>
        <small>The page every lead lands on, and you own it.</small>
      </div>
      <div class="service-frame" data-frame="1">
        <div class="eyebrow">02 / AI + TRADITIONAL SEO</div>
        <h2>Search & AI visibility</h2>
        <p>
          Search work for Google results, AI Overviews and the answers ChatGPT and Perplexity give,
          so the people already searching for what you do can find your site. Technical, on-page and
          content SEO plus AI-answer optimisation, because a growing share of your buyers ask a
          model before they ever open a search box.
        </p>
        <small>Position zero on Google. Named source in AI answers.</small>
      </div>
      <div class="cognexa-panel">
        <div class="cognexa-content">
          <div class="eyebrow">Where our AI search work comes from</div>
          <h2><a href="https://www.cognexa.co.za">Cognexa <span>(↗)</span></a></h2>
          <p>We build AI systems for a living. That’s our second company, <a href="https://www.cognexa.co.za">cognexa.co.za</a>. It’s why optimising for AI search (ChatGPT, Perplexity, Google AI Overviews) ships with every engagement here instead of appearing as a line item.</p>
        </div>
        <div class="cognexa-tags">Automation<br />AI search optimisation<br />Custom AI builds</div>
      </div>
    </div>
  </section>
`;
