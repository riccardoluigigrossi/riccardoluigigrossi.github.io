import { Para, ProductPage } from '../ProductPage';
import { mailto } from '../contact';

// A locked project's page: the same page as the others, with only the blurred cut of
// the work and, under the name, a word on why and a way to ask about it.
function LockedPage({
  name,
  client,
  video,
}: {
  name: string;
  client: string;
  // The blurred cut in /videos; its opening frame is beside it, as <name>-poster.webp.
  video: string;
}) {
  return (
    <ProductPage
      name={name}
      meta={client}
      film={video}
      poster={video.replace(/\.mp4$/, '-poster.webp')}
      loop
      silent
      label="[Locked]"
    >
      <Para>
        This project is locked to protect the client, so you only see a blurred cut of it here.
        If you're recruiting, get in touch to learn more.
      </Para>
      {/* Set like the public pages' [Download in PDF], where they end. */}
      <p className="mb-0 product-end">
        <a href={mailto(`About ${name}`)}>[Ask about this project]</a>
      </p>
    </ProductPage>
  );
}

export function AgenticExperience() {
  return (
    <LockedPage
      name="Agentic Experience"
      client="Global Insurance Group"
      video="confidential-insurance.mp4"
    />
  );
}

export function FluidWebPlatform() {
  return (
    <LockedPage
      name="Fluid Web Platform"
      client="Leading European Bank"
      video="confidential-bank.mp4"
    />
  );
}
