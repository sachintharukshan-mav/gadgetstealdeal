export type CategoryFaq = {
  q: string;
  a: string;
};

export type CategoryContent = {
  summary: string;
  metaDescription: string;
  overview: string[];
  checks: string[];
  faqs: CategoryFaq[];
  guideSlugs: string[];
  relatedCategories: string[];
};

export const categoryContent: Record<string, CategoryContent> = {
  "coffee-makers": {
    summary:
      "Espresso machines, portable 3-in-1 capsule and ground brewers, manual presses and the burr grinders that feed them, checked against our tracked prices.",
    metaDescription:
      "Coffee makers and espresso machines tracked on AliExpress, including portable 3-in-1 brewers and burr grinders. Compare listed prices, order history and verified drops.",
    overview: [
      "The coffee listings that pass our filters are mostly espresso-focused: countertop machines, portable electric brewers that take capsules or ground coffee, manual presses and burr grinders. Many listings here are grinders rather than brewers, and several machines are built for travel or car use, so check the title before comparing prices.",
      "Start with the drink you make most often. A capsule machine is quick and consistent but tied to the pod format it accepts; a portable 3-in-1 brewer can use capsules or ground coffee but makes small shots for travel. If you buy whole beans, budget for a burr grinder as well as the brewer.",
    ],
    checks: [
      "Decide between espresso, capsules, manual press or travel brewing before comparing prices.",
      "Confirm the capsule or pod format, portafilter size and whether ground coffee is accepted.",
      "Check voltage and plug type for home use; many portable brewers are designed for car or camping power.",
      "For grinders, look for burr rather than blade grinding and check the grind settings and hopper size.",
      "Allow for cleaning: milk-capable machines and capsule brewers need regular flushing.",
    ],
    faqs: [
      {
        q: "Is every listing in this category a coffee maker?",
        a: "No. The category also includes electric and manual burr grinders and presses. Read the title and specifications to see whether you are buying a brewer, a grinder or an accessory.",
      },
      {
        q: "Can a portable 3-in-1 coffee maker replace a kitchen espresso machine?",
        a: "It is designed for small shots and travel or camping use, often from a car or USB-style supply. A countertop machine generally gives you a larger water reservoir, a proper steam wand and mains power; check the listing for what the portable model actually includes.",
      },
      {
        q: "Do I need a separate grinder?",
        a: "Only if you buy whole beans. Pre-ground coffee works in ground-coffee brewers, but fresh grinding with a burr grinder gives you more control over espresso and drip recipes.",
      },
    ],
    guideSlugs: ["coffee-makers-under-100", "best-coffee-grinders-under-50"],
    relatedCategories: ["kitchen-appliances", "kitchen-gadgets", "outdoor-patio"],
  },

  "air-fryers": {
    summary:
      "Basket and oven-style air fryers that passed our filters, from compact 5L models to an 18L toaster-oven design and a 24V portable unit.",
    metaDescription:
      "Air fryers tracked on AliExpress, including 5L to 8.5QT baskets, an 18L toaster-oven style model and a 24V portable fryer. Compare prices and order history.",
    overview: [
      "This is a deliberately small category: only eleven air-fryer listings cleared our filters. Most are basket-style models between 5L and 8.5QT, with one 18L toaster-oven design, a 15L retro-style countertop oven and a 24V portable fryer. Prices span roughly $51 to $304 at the last check.",
      "Capacity is not the same as cooking area. A deep basket suits fries, wings and small batches; an oven-style model gives you racks and a wider footprint. Measure the counter and the cupboard clearance first, then check the voltage and plug for your kitchen.",
    ],
    checks: [
      "Measure width, depth and overhead clearance; oven-style fryers need more room for the door and heat.",
      "Choose basket or oven style based on the food you cook and how much counter space you can spare.",
      "Check voltage and plug type. Some listings are 220V/110V models; the 24V portable unit needs a matching power source.",
      "Confirm wattage, capacity and whether the basket or racks are dishwasher-safe.",
      "Look at order history and seller evaluation as well as the price badge; this category is thin, so there are fewer alternatives to compare.",
    ],
    faqs: [
      {
        q: "Why are there only eleven air fryers?",
        a: "Our catalogue is filtered for clear titles, enough recent orders, positive marketplace evaluation and tracked price data. Many marketplace air-fryer listings are near-duplicates or lack a usable listing title, so the shortlist stays small.",
      },
      {
        q: "What is the difference between a basket air fryer and an oven-style model?",
        a: "Basket models have a pull-out drawer for shaking and turning food. Oven-style models use racks or trays in a larger enclosure, like the 18L model in this category, and behave more like a compact convection oven.",
      },
      {
        q: "Can I use the 24V portable air fryer at home?",
        a: "A 24V model is designed for a 24V supply such as a truck, RV or compatible power setup. It is not a plug-and-play mains appliance unless the listing explicitly includes a suitable adapter, so verify the power source before buying.",
      },
    ],
    guideSlugs: ["best-air-fryers-small-kitchens"],
    relatedCategories: ["kitchen-appliances", "kitchen-gadgets"],
  },

  "kitchen-gadgets": {
    summary:
      "Small countertop helpers such as knife sharpeners, oil sprayers, digital scales, vegetable choppers and milk frothers, mostly priced under $20.",
    metaDescription:
      "Kitchen gadgets tracked on AliExpress: knife sharpeners, oil sprayers, digital scales, choppers and frothers. Compare prices, product signals and verified drops.",
    overview: [
      "This category is made up of small kitchen tools rather than full appliances. Common listings include knife sharpeners, oil dispensers and sprayers, digital kitchen and coffee scales, vegetable choppers, milk frothers and sous-vide-style accessories. The median tracked price is under $10, so shipping and bundle contents can matter as much as the item price.",
      "Use the listings to compare form factor and materials rather than trusting a long feature list. A stainless-steel chopper or a glass oil bottle may be more useful than a slightly cheaper plastic version, but confirm the actual material, capacity and what is included in the listing photos.",
    ],
    checks: [
      "Check the material that touches food, especially for choppers, scales and oil bottles.",
      "Confirm manual or electric operation and whether batteries or a charging cable are included.",
      "Check the dimensions and capacity; small gadgets are easy to order in the wrong size.",
      "For scales, look at the stated accuracy and maximum weight, and whether the unit can switch between grams and ounces.",
      "Compare the delivered price across listings, since low item prices often have offset shipping costs.",
    ],
    faqs: [
      {
        q: "Are these complete kitchen appliances?",
        a: "Mostly no. This category focuses on handheld and countertop gadgets and tools. Full-size kettles, cookers and processors are listed under Kitchen Appliances.",
      },
      {
        q: "Why are many prices below $10?",
        a: "These are small, low-cost items. A low item price is only part of the total: open the AliExpress listing to check shipping, taxes and what accessories are included.",
      },
      {
        q: "Are digital scales accurate enough for coffee?",
        a: "Coffee-scale listings here claim 0.1g resolution and a timer. That is a useful spec to compare, but read recent buyer feedback on AliExpress and check the maximum weight before relying on it for espresso doses.",
      },
    ],
    guideSlugs: ["how-to-spot-a-real-aliexpress-deal"],
    relatedCategories: ["kitchen-appliances", "coffee-makers", "air-fryers"],
  },

  "smart-home": {
    summary:
      "Zigbee sensors, curtain switch modules, smart LED strips, fingerprint padlocks and other app-controlled home devices.",
    metaDescription:
      "Smart home sensors, switches, LED strips, locks and plugs tracked on AliExpress. Check hub and ecosystem compatibility before comparing prices.",
    overview: [
      "The smart-home listings here cover several different jobs: temperature and humidity sensors, door and window sensors, curtain switch modules, LED strips and curtain lights, fingerprint padlocks and smart plugs. Many of the sensors are Zigbee devices, while lights and plugs often connect over Wi-Fi.",
      "Compatibility is the main buying decision. Zigbee sensors and switch modules usually need a Zigbee hub or bridge, while Wi-Fi devices connect directly to your router and an app. Read the listing for the supported ecosystem and whether it works with your existing hub, Alexa, Google Home or Apple Home setup before comparing prices.",
    ],
    checks: [
      "Identify whether the device is Zigbee, Wi-Fi or another protocol, and whether you already own a compatible hub or bridge.",
      "Check the app and ecosystem support in the listing, including whether a hub is sold separately.",
      "For curtain and blind modules, confirm the motor type and wiring before buying; these are not plug-in gadgets.",
      "For LED strips and curtain lights, check the power supply, length, connector type and whether the controller is included.",
      "For sensors and locks, check the battery type and whether you are comfortable installing and configuring the device yourself.",
    ],
    faqs: [
      {
        q: "Do Zigbee sensors need a hub?",
        a: "In most setups, yes. Zigbee sensors pair with a Zigbee coordinator such as a compatible smart-home hub. Check the listing and your existing hub before buying; a Wi-Fi device is usually simpler if you do not already have one.",
      },
      {
        q: "Can I control these devices with Alexa or Google Home?",
        a: "Many listings mention Alexa, Google Home or the Tuya/Smart Life style apps, but support can depend on the exact model and hub you use. Confirm the ecosystem in the listing and check recent buyer questions.",
      },
      {
        q: "Are the smart locks suitable as the only lock on an exterior door?",
        a: "The listings here include fingerprint padlocks and switch modules intended for specific uses. Treat them as supplementary security unless the seller explicitly documents a suitable door-lock rating and installation. Use a proper deadbolt as your primary lock.",
      },
    ],
    guideSlugs: ["smart-bulbs-that-work-everywhere", "smart-speakers-vs-displays"],
    relatedCategories: ["smart-speakers", "security-cameras", "home-office"],
  },

  "home-office": {
    summary:
      "Desk and computer accessories: USB microphones, webcams, mechanical keyboards, mice, monitor light bars, hubs and stands.",
    metaDescription:
      "Home office accessories tracked on AliExpress, including FIFINE microphones and webcams, mechanical keyboards, USB hubs and desk lighting, with price history.",
    overview: [
      "This category covers accessories that sit around a computer rather than furniture. The feed includes USB/XLR microphones, 1440p webcams, mechanical keyboards, lightweight gaming mice, USB-C hubs, monitor light bars and desk stands. Keyboards and microphones make up much of the shortlist, alongside monitor lights and docking accessories.",
      "Work out which connection you need first: USB-A or USB-C, wired or wireless, and whether a hub or stand is included. For keyboards, layout and switch type matter more than extra RGB modes; for webcams and microphones, confirm the resolution, connection and mounting method.",
    ],
    checks: [
      "Check the connection: USB-A versus USB-C, wired or wireless, and whether a cable or adapter is included.",
      "For keyboards, confirm the layout, switch type and whether the keycaps or switches are hot-swappable.",
      "For microphones, check whether the listing is USB, XLR or both, and whether a stand or shock mount is included.",
      "For webcams and monitor lights, check the clip or tripod mount and whether it fits your screen thickness.",
      "For hubs and docks, verify the ports, video output and power-delivery rating you actually need.",
    ],
    faqs: [
      {
        q: "Are the mechanical keyboards ready to use out of the box?",
        a: "Most are complete keyboards, but bundle contents vary. Check whether keycaps, switches and a cable are included, and whether the model uses standard hot-swap sockets if you plan to change switches later.",
      },
      {
        q: "Do these microphones work over USB or XLR?",
        a: "It depends on the listing. The FIFINE microphone in this category is described as USB/XLR, while cheaper desktop mics are often USB only. Check before buying if you already own an audio interface.",
      },
      {
        q: "Will a monitor light bar fit my display?",
        a: "Check the mounting clip and supported screen thickness in the listing. Curved or unusually thick monitors can be a poor fit, so also look at buyer photos when available.",
      },
    ],
    guideSlugs: ["mechanical-keyboards-under-80", "best-desk-gadgets-under-50"],
    relatedCategories: ["phone-accessories", "gaming", "tv-audio"],
  },

  "gaming": {
    summary:
      "Controllers, gaming headsets, arcade and leverless fight controllers, capture cards, mice and handheld gaming gear.",
    metaDescription:
      "Gaming controllers, headsets, arcade sticks, capture cards and handhelds tracked on AliExpress. Compare platform compatibility and tracked prices before buying.",
    overview: [
      "The gaming category is broad: wireless and wired gamepads, gaming headsets, arcade sticks and leverless controllers, capture cards, gaming mice and handheld devices. The most frequently ordered listings include third-party controllers for Switch, PC, Android and Xbox, plus low-latency wireless headsets.",
      "Platform compatibility matters most. A controller described as suitable for Switch may also work on PC or mobile, but not necessarily on Xbox or PlayStation. Check the exact platform list, connection type and whether Hall-effect sticks or triggers are included before comparing prices.",
    ],
    checks: [
      "Confirm the platforms you will use, such as PC, Switch, Switch 2, Android, iOS, PS5 or Xbox.",
      "Check the connection: wired, 2.4GHz dongle or Bluetooth, and whether the dongle is included.",
      "For controllers, look at stick and trigger technology, layout and whether a charging dock is bundled.",
      "For headsets, check microphone type, wireless range and platform compatibility.",
      "For leverless or arcade controllers, verify the button layout, console compatibility and whether it is officially licensed.",
    ],
    faqs: [
      {
        q: "Are these controllers official first-party pads?",
        a: "No. Most listings here are third-party controllers and accessories. Some name the platforms and consoles they work with, but you should verify compatibility with your exact console or PC and check recent buyer feedback on AliExpress.",
      },
      {
        q: "What are Hall-effect sticks?",
        a: "They use magnetic sensing rather than traditional potentiometers, which is intended to reduce stick drift over time. Several controllers in this category advertise Hall-effect sticks or TMR sticks; confirm the exact model in the listing.",
      },
      {
        q: "Which controllers work with Switch 2 and PC?",
        a: "Look for listings that explicitly name both platforms. Many third-party pads support Switch and PC over Bluetooth or a dongle, but firmware and button layout can vary by model.",
      },
    ],
    guideSlugs: ["how-to-spot-a-real-aliexpress-deal", "how-to-read-aliexpress-seller-ratings"],
    relatedCategories: ["home-office", "tv-audio", "phone-accessories"],
  },

  "tv-audio": {
    summary:
      "Wireless earbuds, headphones, soundbars, passive and active speakers, subwoofers, amplifiers and home-theater accessories.",
    metaDescription:
      "TV and audio gear tracked on AliExpress: earbuds, headphones, soundbars, speakers, amplifiers and subwoofers, with price history and seller signals.",
    overview: [
      "This category is wider than TV sound. It includes wireless earbuds and headphones, soundbars, bookshelf and outdoor speakers, subwoofers, amplifiers and other home-theater pieces. Baseus and QCY earbuds appear among the most frequently ordered items, while the rest of the feed ranges from compact speakers to component-style audio.",
      "Decide whether you are buying a complete speaker or a part of a system. Passive speakers and raw drivers need a suitable amplifier, while a soundbar or Bluetooth speaker is ready to use. For soundbars, check HDMI ARC, optical and Bluetooth inputs; for speakers, impedance and power handling determine whether your amp can drive them.",
    ],
    checks: [
      "Check whether a speaker is active, passive or just a replacement driver; passive models need an amplifier.",
      "For soundbars, confirm HDMI ARC/eARC, optical or Bluetooth inputs and whether a subwoofer is included.",
      "For earbuds and headphones, check Bluetooth version, codec support, battery claims and water resistance.",
      "Match amplifier output and speaker impedance rather than relying on a wattage number alone.",
      "Check the physical dimensions for your TV unit or room, especially for subwoofers and bookshelf speakers.",
    ],
    faqs: [
      {
        q: "Do passive speakers need a separate amplifier?",
        a: "Yes. A passive bookshelf speaker or raw driver needs an external amplifier or AV receiver. If you want a plug-and-play setup, look for powered speakers or a soundbar instead.",
      },
      {
        q: "What should I check on a soundbar?",
        a: "Confirm which inputs your TV supports, such as HDMI ARC, optical or Bluetooth, and whether the listing includes a subwoofer, remote and cables. A slim bar with the wrong input will not simplify your setup.",
      },
      {
        q: "Why are earbuds in the TV and audio category?",
        a: "They are audio products that share the same marketplace listings and price-tracking checks. Use the sort and search tools or the filtered cards to compare within the sub-type you want.",
      },
    ],
    guideSlugs: ["best-soundbars-small-living-rooms", "best-small-soundbars", "smart-speakers-vs-displays"],
    relatedCategories: ["smart-speakers", "home-office", "projectors"],
  },

  "baby-kids": {
    summary:
      "Baby monitors, white-noise and wake-up lights, wearable breast pumps, night-light projectors and diaper bags.",
    metaDescription:
      "Baby and kids gear tracked on AliExpress, including baby monitors, white-noise machines, wearable breast pumps and night lights, with tracked prices and order history.",
    overview: [
      "Listings in this category cluster around sleep, feeding and watching over a baby. Common items include white-noise machines and wake-up lights, night-light projectors, wearable breast pumps, diaper bags and a handful of baby monitors with dedicated parent screens.",
      "Buy for the routine you actually have. A white-noise machine or sunrise light is simple and portable, while a monitor or wearable pump has more parts to check: power, fit, replacement accessories and local safety guidance. Read the listing specifications closely rather than relying on the product title alone.",
    ],
    checks: [
      "For monitors, check the screen, camera resolution, connection type and whether recording is local or app-based.",
      "For wearable pumps, confirm flange sizes, replacement parts and cleaning instructions in the listing.",
      "For white-noise machines and lights, check volume controls, timers, power source and whether a plug is included.",
      "Look for clear age guidance on toys, projectors and small parts, and keep small accessories away from infants.",
      "Remember that plugs, voltage and safety standards vary by country; confirm the listing matches your local requirements.",
    ],
    faqs: [
      {
        q: "Are the baby monitors Wi-Fi or a dedicated wireless screen?",
        a: "Both types appear on AliExpress. A dedicated monitor uses its own parent screen and wireless link, while Wi-Fi cameras use an app. Check the listing title and specs, and if it is a Wi-Fi camera also review its security and storage terms.",
      },
      {
        q: "Are wearable breast pumps one-size-fits-all?",
        a: "No. Fit depends on flange size and comfort, and listings may include only certain sizes. Check what is included and whether replacement flanges and valves are available before buying.",
      },
      {
        q: "Are these products certified for my country?",
        a: "We do not claim certification. Check the listing, labels and seller documentation, and follow any local electrical or child-safety requirements. Do not use a product for infant sleep unless it is explicitly designed for that purpose.",
      },
    ],
    guideSlugs: ["how-to-spot-a-real-aliexpress-deal"],
    relatedCategories: ["toys-hobby", "smart-home", "personal-care"],
  },

  "smart-speakers": {
    summary:
      "Portable Bluetooth speakers, waterproof outdoor speakers, clip-on mini speakers, karaoke mics and a few smart-display style devices.",
    metaDescription:
      "Smart speakers and portable Bluetooth speakers tracked on AliExpress. Compare waterproof ratings, battery life, speaker size and live price history.",
    overview: [
      "Most listings in the smart-speakers category are portable Bluetooth speakers rather than voice-assistant devices. The feed includes rugged outdoor and shower speakers, magnetic clip-on mini speakers, karaoke and party speakers, sleep speakers and some compact smart-display or radio-style units.",
      "If you want hands-free voice control, check the title and specs for the assistant ecosystem; many products here are Bluetooth-only. For outdoor use, look at the IP rating, battery runtime and whether the speaker has a strap, clip or handle. Loudness claims are hard to compare, so check driver size, power and recent buyer feedback.",
    ],
    checks: [
      "Confirm whether you need Bluetooth only or built-in Alexa/Google Assistant support.",
      "For outdoor or shower use, check the IP rating and sealing around the charging port.",
      "Check battery capacity and playtime, and whether charging uses USB-C.",
      "For pairing and stereo modes, confirm whether two speakers are required or sold separately.",
      "Look at dimensions, weight and mounting options such as clips, straps or tripod threads.",
    ],
    faqs: [
      {
        q: "Are these real smart speakers with Alexa or Google Assistant?",
        a: "Some are, but many are Bluetooth speakers with no voice assistant. Read the listing title and specs carefully; if hands-free voice control is essential, look for an explicit assistant or smart-home ecosystem mention.",
      },
      {
        q: "What does IPX7 or IP68 mean on a speaker?",
        a: "Those are water- and dust-ingress ratings that indicate resistance to splashes or immersion under specified conditions. Check how the rating is stated in the listing and remember that worn seals or damaged ports can reduce protection.",
      },
      {
        q: "Can I use these as TV speakers?",
        a: "A Bluetooth speaker can play TV audio if your TV supports Bluetooth output, but it will not decode surround formats like a soundbar. Check the TV's Bluetooth settings and latency before relying on it for films.",
      },
    ],
    guideSlugs: ["smart-speakers-vs-displays", "best-soundbars-small-living-rooms", "best-small-soundbars"],
    relatedCategories: ["tv-audio", "outdoor-patio", "smart-home"],
  },

  "security-cameras": {
    summary:
      "Indoor Wi-Fi cameras, outdoor PTZ and PoE models, bulb cameras and peephole viewers, with clear checks for storage, power and renter-friendly setup.",
    metaDescription:
      "Security cameras tracked on AliExpress, including indoor Wi-Fi, outdoor PTZ and PoE models. Check local storage, cloud plans, power and renter-friendly mounting before buying.",
    overview: [
      "The security-camera listings here span indoor pan-and-tilt cameras, outdoor dual-lens PTZ models, PoE bullet cameras, bulb cameras, peephole viewers and compact Wi-Fi cameras. Several listings carry brand-style names for the same generic hardware, so compare the specification and order history rather than assuming the name guarantees quality.",
      "Storage and power decide whether a camera is right for you. Some cameras support a microSD card or local network recording, while others depend on a cloud plan that may have a free tier and paid subscription. We do not label any camera subscription-free unless the listing clearly states local storage options; check the app and seller terms before buying. For renters, plug-in Wi-Fi, bulb or peephole cameras are usually easier to install without drilling than outdoor PoE or wired setups.",
    ],
    checks: [
      "Decide where you will record: microSD card, local recorder/NVR, or cloud. Check the listing and app terms for subscription costs.",
      "Match indoor versus outdoor: an outdoor camera needs weather resistance and suitable mounting, while an indoor pan-and-tilt camera is not automatically weatherproof.",
      "Check power: battery, USB plug, mains adapter, bulb socket or PoE. PoE requires a compatible recorder or injector and network cable.",
      "For renters, look for no-drill mounts, plug-in power and easy removal; check whether adhesive mounts suit your wall.",
      "Verify Wi-Fi band support, night vision, field of view and video resolution in the listing rather than relying on the title.",
      "We do not recommend concealed or hidden cameras for covert recording; buy a visible camera for legitimate home security.",
    ],
    faqs: [
      {
        q: "Do these security cameras need a monthly subscription?",
        a: "The listing price does not tell you. Many cameras accept a microSD card for local recording, while some app features or cloud storage require a paid plan. Read the listing and app details carefully, and do not assume there are no ongoing costs unless local recording is explicitly supported.",
      },
      {
        q: "Which cameras are easiest for renters to install?",
        a: "Indoor plug-in Wi-Fi cameras, bulb cameras and peephole viewers usually avoid permanent wiring or holes. Check the plug and mount type, and make sure any adhesive mount can be removed without damaging the surface. Outdoor PTZ and PoE models often need mains power, drilling or a network cable.",
      },
      {
        q: "Can I use an indoor camera outdoors?",
        a: "Only if the listing says it is designed for outdoor use and gives a suitable weather resistance rating. Outdoor use also needs secure mounting and power. Do not expose a standard indoor camera to rain or extreme temperatures.",
      },
      {
        q: "How can I check whether the video quality claim is realistic?",
        a: "Look beyond the resolution number for the sensor, lens, night-vision LEDs, frame rate and recent buyer photos or videos on AliExpress. A 4K label on a low-cost camera matters less than clear daytime and low-light footage. Our card metrics show order history and seller evaluation, not independent lab tests.",
      },
    ],
    guideSlugs: ["budget-security-cameras-renters", "best-4k-8mp-poe-ip-cameras", "best-pet-cameras"],
    relatedCategories: ["smart-home", "pet-tech", "baby-kids"],
  },

  "phone-accessories": {
    summary:
      "GaN chargers, USB-C cables, power banks, MagSafe and magnetic car mounts, wireless chargers and phone stands.",
    metaDescription:
      "Phone chargers, power banks, USB-C cables, magnetic mounts and stands tracked on AliExpress. Compare wattage, compatibility and tracked prices.",
    overview: [
      "This category is mostly charging and mounting gear: multi-port GaN wall chargers, USB-C cables, mini and high-capacity power banks, magnetic MagSafe-style mounts and pads, and car phone holders. Order counts are high on this part of the catalogue, so the listings are well tested by marketplace volume even though we do not run our own lab tests.",
      "Wattage labels are only half the story. A fast-charging phone needs a charger and cable that both support a compatible protocol such as USB Power Delivery or Quick Charge, and multi-port chargers often share their maximum output across ports. For magnetic mounts, check whether the listing is a holder only or includes wireless charging.",
    ],
    checks: [
      "Confirm the charging protocol your phone uses and whether the charger and cable both support it.",
      "On multi-port chargers, check the output per port rather than assuming every port delivers the maximum wattage.",
      "For power banks, check capacity, output wattage and whether a USB-C cable is built in.",
      "For magnetic mounts, check phone compatibility, magnet strength and whether wireless charging is included.",
      "Check the plug type for your region and whether a car charger or wall adapter is included.",
    ],
    faqs: [
      {
        q: "Will a 240W charger fast-charge every phone?",
        a: "No. The charger's maximum output is shared across ports and the phone only draws what its own charging protocol supports. Check that your phone and cable support the same fast-charge standard before choosing the highest number.",
      },
      {
        q: "Are all magnetic car mounts wireless chargers?",
        a: "No. Many are simple magnetic holders and some add a ring or stand without charging. Look for an explicit wireless-charging spec and check whether a power cable or adapter is included.",
      },
      {
        q: "How should I compare power bank capacities?",
        a: "Compare watt-hours as well as milliamp-hours, and check the rated output wattage. Airline rules often limit capacity, so check the printed rating before travelling.",
      },
    ],
    guideSlugs: ["usb-c-chargers-power-banks"],
    relatedCategories: ["home-office", "car-tech", "smart-home"],
  },

  "kitchen-appliances": {
    summary:
      "Electric kettles, car heating cups, multicookers, rice cookers, meat grinders, blenders and food processors for everyday cooking.",
    metaDescription:
      "Kitchen appliances tracked on AliExpress, including kettles, multicookers, blenders, meat grinders and food processors. Check voltage, capacity and tracked prices.",
    overview: [
      "The kitchen-appliances listings mix portable drink heaters with countertop prep machines. You will find electric kettles and 12V/24V car heating cups, electric multicookers and small rice cookers, stainless-steel meat grinders, food processors and high-wattage blenders.",
      "Power and capacity are the two specs to settle first. Some products are designed for a car's 12V or 24V socket, while others need mains voltage; a model sold with an EU or US plug may not suit your kitchen. For blenders and grinders, check the motor wattage, bowl or jar size and whether spare parts are available.",
    ],
    checks: [
      "Confirm whether the appliance is mains-powered, 12V or 24V, and check the plug type for your country.",
      "Check capacity against your household; compact travel kettles and 5L meat grinders serve very different jobs.",
      "For blenders and grinders, compare wattage, blade material and jar or bowl capacity.",
      "Check whether bowls, jugs and blades are dishwasher-safe and whether replacement parts are listed.",
      "Allow for counter space, noise and cleaning time, especially with high-power motors.",
    ],
    faqs: [
      {
        q: "Can I use a 12V or 24V car heating cup at home?",
        a: "Only with a suitable matching power supply. A car heating cup is designed for a vehicle socket, while home kettles use mains voltage. Do not plug a 12V/24V model into a wall outlet without the correct adapter from the listing.",
      },
      {
        q: "What is the difference between a multicooker and a rice cooker?",
        a: "A multicooker is designed for several cooking modes, such as hot pot, rice and stews, in one pot. A dedicated rice cooker focuses on rice and often has a simpler control panel. Check the capacity and functions you will actually use.",
      },
      {
        q: "Are replacement parts easy to find?",
        a: "Not always. Before buying a blender, grinder or electric kettle, check whether the listing shows spare jugs, blades, seals or filters. Generic models may have fewer replacement options than established brands.",
      },
    ],
    guideSlugs: ["best-blenders-smoothies-under-60"],
    relatedCategories: ["kitchen-gadgets", "coffee-makers", "air-fryers"],
  },

  "cleaning-organization": {
    summary:
      "Handheld steam cleaners, electric spin scrubbers, window cleaners, cordless wet-dry mops, car wash brushes and vacuum storage bags.",
    metaDescription:
      "Cleaning and organization tools tracked on AliExpress, including steam cleaners, spin scrubbers, mops and storage solutions, with tracked prices and order history.",
    overview: [
      "This category combines powered cleaning tools with practical storage helpers. Popular listings include handheld steam cleaners, electric spin scrubbers, cordless window cleaners, a cordless wet-dry mop, long-handled car wash brushes, and vacuum storage bags and shoe or closet organizers.",
      "For powered cleaners, check the power source and voltage before anything else. Some steam cleaners are corded 110V models, while scrubbers and window cleaners run on rechargeable batteries. For storage bags and organizers, check dimensions, capacity and whether a pump is included, since a bag that does not fit is no saving.",
    ],
    checks: [
      "Check corded versus cordless and confirm voltage and plug type for your country.",
      "For steam cleaners, check heat-up time, tank capacity, accessories and whether the listing specifies 110V or 220V.",
      "For battery-powered scrubbers and window cleaners, compare runtime, charging port and replacement brush heads.",
      "For mops and washers, confirm tank size, roller or brush type and whether spares are available.",
      "For storage bags and organizers, check dimensions, load capacity and whether an air pump is included.",
    ],
    faqs: [
      {
        q: "Do the steam cleaners work in every country?",
        a: "No. Some listings are explicitly 110V with a US plug. Check the voltage and plug type in the listing and use a compatible outlet or suitable voltage converter where required; mains-powered heating appliances can be unsafe on the wrong voltage.",
      },
      {
        q: "Are spin scrubbers and window cleaners cordless?",
        a: "Many are rechargeable cordless tools, but battery life and charging vary by listing. Check the runtime, charging cable and replacement brush availability before buying.",
      },
      {
        q: "What is included with the vacuum storage bags?",
        a: "The title usually states whether a pump is included and how many bags are in the pack. Check the size and whether the pump is manual or electric before ordering.",
      },
    ],
    guideSlugs: ["robot-vacuum-maintenance-checklist", "best-vacuums-under-300"],
    relatedCategories: ["vacuums-floor-care", "kitchen-gadgets", "smart-home"],
  },

  "outdoor-patio": {
    summary:
      "Portable power stations, folding solar panels, camping lanterns, bug zappers and cordless yard and patio gear.",
    metaDescription:
      "Outdoor and patio gear tracked on AliExpress: portable power stations, solar panels, camping lights, grill and yard accessories, with tracked price history.",
    overview: [
      "Outdoor-patio splits into two broad jobs: camping and emergency power or lighting, and tools for the yard. The listings include portable power stations and solar generators, foldable solar panels, rechargeable camping lanterns, mosquito-killer lamps and cordless outdoor tools such as blowers.",
      "For power stations, compare watt-hours for runtime and continuous AC watts for what you can run. Solar panels must match the station's input voltage and connector, and a folding panel's rated watts are a best-case figure. For camping lights, check lumens, battery capacity, charging method and weather resistance.",
    ],
    checks: [
      "For power stations, check watt-hours, continuous and surge AC output, outlet types and charging time.",
      "Confirm solar-panel voltage, connector and whether it is compatible with your power station before buying.",
      "For lanterns and camping lights, compare battery capacity, brightness modes, weight and water resistance.",
      "For outdoor tools, check whether a battery is included and whether it uses a proprietary battery platform.",
      "Check the weight and packed size if you plan to carry the gear to a campsite or keep it in an emergency kit.",
    ],
    faqs: [
      {
        q: "Can a portable power station run my fridge during an outage?",
        a: "It depends on the fridge's running and surge wattage as well as the station's output and battery capacity. Check the station's continuous and surge AC ratings, add up what you need at once, and expect a modest watt-hour station to provide hours rather than days of backup.",
      },
      {
        q: "Can I use any solar panel with a solar generator?",
        a: "No. The panel's voltage, current and connector must be compatible with the station's solar input. Check the manual or listing for the accepted input range before buying a separate panel.",
      },
      {
        q: "Are cordless outdoor tools sold with batteries?",
        a: "Bundle contents vary. Some listings include a battery and charger, while others are bare tools designed to use a specific battery platform. Verify what is in the box and the battery voltage in the listing.",
      },
    ],
    guideSlugs: ["best-portable-power-stations-under-300"],
    relatedCategories: ["car-tech", "smart-home", "cleaning-organization"],
  },

  "car-tech": {
    summary:
      "Wireless CarPlay adapters, 12V air pumps and tire inflators, dash cams, jump starters, OBD2 scanners, lighting and car gadgets.",
    metaDescription:
      "Car tech tracked on AliExpress: wireless CarPlay adapters, tire inflators, dash cams, jump starters and OBD2 scanners, with tracked price history.",
    overview: [
      "Car-tech is the largest category on DealProven. The most frequently ordered listings are wireless CarPlay adapters and portable air pumps and tire inflators, alongside dash cams, jump starters, OBD2 scanners, LED headlight bulbs and car-cleaning tools. Prices range from small accessories to higher-ticket dash cams and lighting kits.",
      "Compatibility comes first. A wireless CarPlay adapter needs a car with wired CarPlay and a supported phone; an OBD2 scanner needs a compatible vehicle and app; a jump starter must suit your engine size. For air pumps, check whether the model is battery-powered or runs from the 12V socket, and what pressure and inflation speed it claims.",
    ],
    checks: [
      "For CarPlay or Android Auto adapters, confirm your car has the wired version and check the phone system requirements.",
      "For air pumps, check power source, maximum PSI, battery capacity and whether a nozzle set is included.",
      "For dash cams and lighting, confirm voltage, mounting hardware and whether the kit is for one bulb, a pair or a full set.",
      "For jump starters, check peak and clamp amperage, battery capacity and suitability for your engine size.",
      "For OBD2 scanners, verify the supported protocols and whether the app works with your phone.",
    ],
    faqs: [
      {
        q: "Will a wireless CarPlay adapter work in any car?",
        a: "No. It normally needs a car with factory wired CarPlay and a compatible iPhone. Check the listing for supported models and whether your car's USB port supplies enough power. Android Auto support is a separate requirement and not every adapter offers both.",
      },
      {
        q: "Are tire inflators cordless or 12V powered?",
        a: "Both appear in this category. Cordless models run from a built-in rechargeable battery, while 12V models plug into the car socket. Check the listing for the power source, maximum PSI and battery capacity; a display and auto-stop feature can make topping up easier.",
      },
      {
        q: "How do I choose a dash cam for my car?",
        a: "Decide whether you want a front-only or front-and-rear camera, check night-vision claims and the sensor used, and confirm how it is powered for parking mode. See our Best Dash Cams Under $100 guide for a starting shortlist.",
      },
    ],
    guideSlugs: ["best-dash-cams-under-100", "best-wireless-carplay-adapters"],
    relatedCategories: ["phone-accessories", "outdoor-patio", "toys-hobby"],
  },

  "pet-tech": {
    summary:
      "Automatic pet feeders and water fountains, grooming gloves, hair-removal tools, smart litter boxes, clippers and pet cameras.",
    metaDescription:
      "Pet tech tracked on AliExpress: automatic feeders, stainless-steel water fountains, grooming tools, litter boxes and pet cameras, with tracked prices.",
    overview: [
      "The pet-tech listings mostly cover feeding, watering and grooming. There are stainless-steel water fountains in 2.2L to 7L sizes, automatic feeders, self-cleaning litter boxes, grooming gloves, de-shedding tools, pet clippers and a few Wi-Fi pet cameras. Some products are accessories for larger systems, such as deodorant cubes for a specific litter box.",
      "Match the product to your pet's size and habits. A 2L fountain suits one cat, while a larger fountain or feeder may suit multiple pets or a dog; automatic feeders need the right kibble size to avoid jams. For powered fountains and cameras, check the charging method, pump or app requirements, and availability of replacement filters or parts.",
    ],
    checks: [
      "For water fountains, check capacity, material, pump noise, filter availability and whether a plug or USB adapter is included.",
      "For feeders, confirm capacity, portion control, kibble-size limits and whether it works on batteries or mains power.",
      "For cameras and smart devices, check Wi-Fi band, app requirements, storage and whether a subscription is needed.",
      "For litter boxes, confirm dimensions and that replacement liners, deodorizers or filters are easy to find.",
      "For grooming tools, check suitability for your pet's coat type and whether blades or guards are included.",
    ],
    faqs: [
      {
        q: "Are the pet water fountains wireless?",
        a: "Some listings, including several stainless-steel models here, describe wireless or rechargeable fountains with a sensor. Others need a USB plug, which may not be included. Check the power method and whether a 5V adapter is in the box.",
      },
      {
        q: "Do any pet feeders include a camera?",
        a: "Camera feeders exist, but check the listing title carefully. This category also links to our pet-camera guide, which covers indoor cameras and camera feeders separately. Confirm the exact model, app and storage terms before buying.",
      },
      {
        q: "Which automatic litter box accessories fit my litter box?",
        a: "Availability depends on the exact brand and model, such as Tonepie or PETKIT systems named in some listings. Accessories are often model-specific, so match the product name and generation in the listing before ordering.",
      },
    ],
    guideSlugs: ["best-pet-cameras"],
    relatedCategories: ["security-cameras", "smart-home", "cleaning-organization"],
  },

  "toys-hobby": {
    summary:
      "RC cars, paper-plane and drone kits, building-block models, fidget toys, controllers and an entry-level 3D printer.",
    metaDescription:
      "Toys and hobby gear tracked on AliExpress, including RC cars, RC planes, building blocks, fidget toys and 3D printers, with tracked price history.",
    overview: [
      "The toys-hobby category mixes remote-control models, building sets and small gadgets. Listings include 1:16 and 1:64 RC cars, a 2.4G paper RC plane and DIY glider, building-block car and camper models, squishy fidget toys and a 3D printer, plus controllers and spare parts.",
      "Check scale, age guidance and parts support before choosing a model. Small 1:64 cars are desktop-sized, while 1:16 off-road cars need more space and may use hobby batteries. Building sets may be compatible with major brick brands, but check the piece count and whether the listing is a complete set or a parts pack.",
    ],
    checks: [
      "Check the recommended age, small parts and whether batteries or a charger are included.",
      "For RC models, confirm scale, drive type, battery type and whether spare batteries and parts are available.",
      "For building sets, check the number of pieces, finished size and whether it is a complete model or accessory pack.",
      "For 3D printers, check the build volume, supported filament and safety features, and plan for ventilation and supervision.",
      "Read the listing title carefully: some products are replacement parts, controllers or upgrade pieces rather than complete toys.",
    ],
    faqs: [
      {
        q: "Are all RC cars here hobby-grade?",
        a: "No. The category includes small toy-grade and desktop drift cars alongside larger models. Check the scale, battery type, motor details and spare-parts availability if you want something that can be repaired and upgraded.",
      },
      {
        q: "Are the building block sets compatible with other brands?",
        a: "Compatibility varies. Check the listing for brick compatibility and piece count, and remember that some sets are more decorative than play-ready. The product page usually shows the finished size.",
      },
      {
        q: "Is the 3D printer suitable for a beginner?",
        a: "The ANYCUBIC Kobra X listing is a consumer 3D printer, but 3D printing still requires setup, slicing software and safety care. Check the build volume, filament type and support before buying, and supervise it while printing.",
      },
    ],
    guideSlugs: ["how-to-spot-a-real-aliexpress-deal", "how-to-read-aliexpress-seller-ratings"],
    relatedCategories: ["gaming", "outdoor-patio", "car-tech"],
  },

  "personal-care": {
    summary:
      "Electric shavers and hair clippers, beard trimmers, massage guns, straighteners, curling irons and electric toothbrushes.",
    metaDescription:
      "Personal care devices tracked on AliExpress, including foil shavers, hair clippers, massage guns, straighteners and toothbrushes, with price history.",
    overview: [
      "Personal-care listings cover hair cutting, shaving, styling and recovery. The feed includes foil shavers, cordless hair clippers and beard trimmers, massage guns, hair straighteners and curling irons, and a few electric toothbrushes. Kemei and ENCHEN models appear frequently, alongside Xiaomi Mijia personal-care items.",
      "Blade and motor quality vary widely at these prices, so decide what you will use most. A foil shaver and a hair clipper do different jobs; a massage gun is for muscle recovery, not hair care. Check charging, water resistance, replacement blades or heads, and whether the voltage matches your outlets or charging routine.",
    ],
    checks: [
      "Match the tool to the job: foil or rotary shaver, hair clipper, beard trimmer, styling iron or massage gun.",
      "Check whether the device is cordless and rechargeable, and which charging cable it uses.",
      "Look for replacement blades, foils, guards or massage heads and whether they are available separately.",
      "For wet/dry devices, confirm the water-resistance rating and do not assume every model is washable.",
      "Check voltage, charging time and runtime; some listings ship with a specific plug or exclude the adapter.",
    ],
    faqs: [
      {
        q: "What is the difference between a foil shaver and a rotary shaver?",
        a: "Foil shavers use oscillating blades behind a thin foil and tend to suit short stubble and neck contours. Rotary shavers use round heads that adapt to facial curves. Either can work well, but the result depends on your hair and technique.",
      },
      {
        q: "Do I need to replace clipper blades?",
        a: "Blades wear out over time, especially with thick hair or frequent use. Check whether replacement blades or guards are listed for the exact model before buying, and clean and oil the blades as recommended.",
      },
      {
        q: "Are these massage guns suitable for medical treatment?",
        a: "They are consumer recovery devices, not medical equipment. Use them for general muscle soreness only and avoid bony areas or injured tissue. See our Best Massage Guns Under $50 guide for the models that passed our filters.",
      },
    ],
    guideSlugs: ["best-massage-guns-under-50", "electric-shavers-sensitive-skin"],
    relatedCategories: ["fitness-wellness", "baby-kids", "phone-accessories"],
  },

  "fitness-wellness": {
    summary:
      "Smart rings, sleep masks, posture and neck supports, massage and recovery tools, and other home wellness devices.",
    metaDescription:
      "Fitness and wellness devices tracked on AliExpress, including smart rings, sleep masks and recovery tools. Compare specs, prices and seller signals.",
    overview: [
      "The fitness-wellness category is mostly compact tracking and recovery products. Smart rings with heart-rate and sleep claims, contoured sleep masks, cervical pillows and posture supports, EMS muscle toners and massage accessories appear alongside other home wellness tools.",
      "Smart rings and wellness gadgets are not medical devices. Wearable readings are approximate and depend on fit, firmware and app support. Check the size guide, compatible phones, battery claims and water resistance, and treat bold health claims on marketplace listings with caution.",
    ],
    checks: [
      "For smart rings, confirm available sizes, sizing method, app support and phone compatibility before ordering.",
      "Check whether any subscription or account is required to use the tracking features; do not assume it is free.",
      "For sleep masks and supports, check dimensions, materials and adjustability for your body.",
      "For EMS or recovery devices, read the contraindications and use instructions carefully.",
      "Remember that wellness trackers are not a substitute for professional medical advice or diagnosis.",
    ],
    faqs: [
      {
        q: "Do smart rings need a subscription?",
        a: "It depends on the model and app. Some listings include basic tracking without a paid plan, while others may charge for advanced features. Check the app details before buying and do not rely on a listing title alone.",
      },
      {
        q: "Can smart rings replace a chest strap or medical monitor?",
        a: "No. Smart rings are consumer wellness devices and readings vary with fit and activity. Do not use them for medical diagnosis or to ignore symptoms; consult a qualified professional for health concerns.",
      },
      {
        q: "How should I choose a sleep mask or neck pillow?",
        a: "Look at the shape, materials, adjustability and whether it is designed for side or back sleeping. For travel pillows, check how you intend to use it and read the dimensions before ordering.",
      },
    ],
    guideSlugs: ["best-massage-guns-under-50", "how-to-spot-a-real-aliexpress-deal"],
    relatedCategories: ["personal-care", "phone-accessories", "smart-home"],
  },

  "e-readers": {
    summary:
      "E-ink ebook readers, pocket e-readers, Android e-ink tablets, color e-paper devices and reading accessories.",
    metaDescription:
      "E-readers tracked on AliExpress, including Bigme Android e-ink readers and XTEINK pocket e-readers. Compare screen size, resolution and tracked prices.",
    overview: [
      "The e-reader listings here range from pocket-sized e-paper devices such as the XTEINK X3 and X4 to larger Android e-ink readers from Bigme. Screen sizes run from around 3.7 inches to over 10 inches, with some color e-paper and phone-style models alongside standard black-and-white readers.",
      "E-ink is easier on the eyes than an LCD, but it refreshes slowly. Choose a screen size and resolution that suit your reading, then check whether you want a simple reader or a full Android device that can run apps. For Android models, verify app-store access, storage, battery life and whether a case or stylus is included.",
    ],
    checks: [
      "Choose a screen size and pixel density that suit pocket reading or longer page sessions.",
      "For Android readers, check the OS version, storage, whether Google Play is supported and which reading apps run well.",
      "Confirm whether the front light, stylus, case or protective cover is included.",
      "Check supported ebook formats and how you will get books onto the device.",
      "Look at battery capacity and charging port; small readers may use USB-C or a magnetic accessory.",
    ],
    faqs: [
      {
        q: "Can these e-readers run Android apps?",
        a: "Several models, including the Bigme readers listed here, state Android 14 and open-system support. Check the exact app compatibility and store access in the listing, as some Chinese-market devices may require side-loading.",
      },
      {
        q: "Is color e-ink worth it for books?",
        a: "Color e-paper is useful for comics, covers and notes, but it usually has lower contrast and fewer colors than an LCD. For long text reading, a black-and-white display with high pixel density is often clearer.",
      },
      {
        q: "What is the difference between the XTEINK X3 and X4?",
        a: "They are pocket e-readers, with the X4 offering a slightly larger 4.3-inch screen and the X3 a 3.7-inch screen in the listings shown. Check storage, official global version and included accessories on each product page.",
      },
    ],
    guideSlugs: ["best-e-readers-under-150"],
    relatedCategories: ["home-office", "phone-accessories", "toys-hobby"],
  },

  "air-climate": {
    summary:
      "Portable fans and circulators, humidifiers, dehumidifiers, moisture absorbers, space heaters and air-quality accessories.",
    metaDescription:
      "Fans, humidifiers, dehumidifiers, space heaters and moisture absorbers tracked on AliExpress. Compare capacity, power and tracked prices.",
    overview: [
      "The air-climate category covers small appliances and accessories for comfort and moisture control. Listings include rechargeable and desktop fans, humidifiers, portable dehumidifiers, hanging moisture-absorber bags, space heaters and a few air-purification or diffuser devices.",
      "For fans and heaters, check power source and room size: many are desktop or camping fans, while plug-in space heaters need a nearby outlet and should have tip-over and overheat protection. For humidifiers and dehumidifiers, match tank or extraction capacity to the room and check whether filters or descaling supplies are needed.",
    ],
    checks: [
      "Check whether the unit is rechargeable, USB-powered or mains-powered, and confirm the plug or voltage.",
      "For space heaters, look for overheat and tip-over protection and never rely on a marketplace listing as a substitute for local electrical safety rules.",
      "For humidifiers, check tank capacity, room size, noise level and whether replacement filters are available.",
      "For dehumidifiers, distinguish plug-in compressor or Peltier units from hanging moisture-absorber bags.",
      "For fans, compare airflow, noise, battery runtime and whether the fan can be tilted or wall-mounted.",
    ],
    faqs: [
      {
        q: "Are these fans rechargeable or plug-in?",
        a: "Both types appear. Rechargeable camping and desk fans have a built-in battery, while most home fans and space heaters need mains power. Check the listing for battery capacity, runtime and charging port.",
      },
      {
        q: "Can I use a 2000W space heater on a single wall outlet?",
        a: "A 2000W heater draws close to the maximum of a typical 15A/120V US circuit and can overload a shared circuit or extension lead. Check your local circuit rating and use a wall outlet directly, keeping the heater clear of flammable materials.",
      },
      {
        q: "What is the difference between a dehumidifier and moisture-absorber bags?",
        a: "A powered dehumidifier extracts moisture from the air, while hanging bags are passive desiccant products for small enclosed spaces like closets. Choose based on the room size and whether you have power available.",
      },
    ],
    guideSlugs: ["air-purifiers-small-bedrooms"],
    relatedCategories: ["smart-home", "home-office", "kitchen-appliances"],
  },

  "streaming-devices": {
    summary:
      "Android TV boxes and HDMI streaming sticks, plus CarPlay and Android Auto box adapters for cars.",
    metaDescription:
      "Android TV boxes, streaming sticks and car streaming boxes tracked on AliExpress. Compare RAM, storage, Wi-Fi and certification claims before buying.",
    overview: [
      "The streaming-devices category is mostly Android TV boxes and compact sticks, with a few car-focused CarPlay/Android Auto boxes mixed in. Listings range from budget 2GB/16GB boxes to 8GB/128GB models advertising Android 16, 8K video support and Wi-Fi 6.",
      "The operating system version and supported formats in a title are seller claims, and not every Android box is Google-certified or fully supported by streaming apps. Before buying, check whether the apps you use will work in your region and at what resolution, how much RAM and storage the model really has, and whether the remote and power adapter are included.",
    ],
    checks: [
      "Check RAM and storage for your apps, and confirm whether the box has an officially supported app store.",
      "Confirm HDMI output and 4K/8K support only if your TV supports it; many budget boxes decode but do not output at the advertised maximum.",
      "Look for dual-band Wi-Fi or Ethernet if the box will be far from your router.",
      "For car boxes, confirm compatibility with your vehicle's wired CarPlay/Android Auto setup and phone.",
      "Check whether the power adapter, HDMI cable and remote are included.",
    ],
    faqs: [
      {
        q: "Will any Android TV box stream Netflix and other paid apps in HD or 4K?",
        a: "Not necessarily. Certification for streaming services varies by model and can change. Check recent buyer feedback and the listing details for the apps you use rather than relying on an '8K' or 'Android 16' headline.",
      },
      {
        q: "Can I use a streaming box with an older TV?",
        a: "If the TV has an HDMI input, a TV box or HDMI stick can usually work with it. You will also need power and a stable Wi-Fi connection, and the box becomes the smart interface rather than the TV itself.",
      },
      {
        q: "What are the car boxes in this category?",
        a: "They are adapter boxes that add wireless CarPlay or Android Auto to compatible cars and provide streaming apps. Only buy one if your car has the required wired system and check the supported models before ordering.",
      },
    ],
    guideSlugs: ["how-to-spot-a-real-aliexpress-deal", "how-to-read-aliexpress-seller-ratings"],
    relatedCategories: ["tv-audio", "projectors", "smart-speakers"],
  },

  "projectors": {
    summary:
      "Compact Android projectors from brands such as Magcubic and XGODY, with native 720p or 1080p panels, auto-focus and keystone correction.",
    metaDescription:
      "Mini and portable projectors tracked on AliExpress. Compare native resolution, ANSI brightness, focus features and live tracked prices.",
    overview: [
      "Most projectors in this category are compact LCD smart projectors with Android built in. Listings include Magcubic models advertising 290 to 1,300 ANSI lumens, native 720p or 1080p panels, auto-focus and keystone correction, plus budget XGODY models. Support for '8K' in a title refers to video decoding or input compatibility, not the native panel resolution.",
      "For a dark bedroom a lower-brightness projector can be enough, while a living room with ambient light needs more output. Check the native resolution, ANSI brightness, screen size at your throw distance, fan noise and whether the built-in Android system supports the streaming apps you want.",
    ],
    checks: [
      "Confirm native resolution separately from '8K supported' or '4K decoding' claims.",
      "Compare ANSI lumens rather than generic lumen numbers, and match brightness to your room.",
      "Check the throw distance and maximum screen size for your room, plus auto-focus and keystone correction features.",
      "For smart models, verify Android version, storage, Wi-Fi bands and app support.",
      "Check the speaker, fan noise, HDMI/USB inputs and whether a remote or tripod is included.",
    ],
    faqs: [
      {
        q: "Is an 8K projector really 8K?",
        a: "Not in this price range. The native panel is usually 720p or 1080p; '8K' marketing often means the player can decode or accept higher-resolution video and downscale it. Look for the native resolution in the listing.",
      },
      {
        q: "How many ANSI lumens do I need?",
        a: "More brightness helps in rooms where you cannot fully darken the room. Check the ANSI figure if it is stated, rather than trusting a seller's unlabelled 'lumens' claim, and read recent buyer photos for a realistic idea.",
      },
      {
        q: "Will the built-in Android system run all streaming apps?",
        a: "Not guaranteed. Some smart projectors have limited app-store support or may not be certified for every service. Check the apps and region you need, and use an HDMI stick or box if the built-in system is restricted.",
      },
    ],
    guideSlugs: ["best-mini-projectors-under-150"],
    relatedCategories: ["tv-audio", "streaming-devices", "smart-speakers"],
  },

  "vacuums-floor-care": {
    summary:
      "Cordless stick and handheld vacuums, wet-and-dry models, compact robot vacuums, battery-powered car vacuums and floor-care accessories.",
    metaDescription:
      "Vacuums and floor care tracked on AliExpress: cordless stick vacuums, handheld and wet-dry cleaners, robot vacuums and accessories, with price history.",
    overview: [
      "The vacuums in this category are mostly cordless stick and handheld models, with a few wet-and-dry cleaners, compact robot vacuums and accessories such as charging stands and filters. Listings include VAKERR, YOFIDRA, Honki, Xiaomi Mijia and other brands, with suction claims ranging from 16kPa to 80kPa.",
      "Suction in kPa is only one number, and brands measure it differently. Runtime, dust-cup size, weight, filter washability and spare-part availability matter more for daily use. Some listings are bare tools designed for a specific battery platform, so check whether a battery and charger are included before comparing prices.",
    ],
    checks: [
      "Confirm what is included: vacuum body, battery, charger, filters, brush heads or floor dock.",
      "Check whether the vacuum uses a proprietary battery or a power-tool battery platform such as Makita or DeWalt.",
      "Compare stated runtime, dust-cup capacity, weight and suction, treating kPa claims as a rough comparison rather than a lab result.",
      "For wet-and-dry cleaners, confirm whether it is safe for the floors you have and how the dirty-water tank is cleaned.",
      "Check filter and brush-roll availability; a cheap vacuum with no spares can cost more over time.",
    ],
    faqs: [
      {
        q: "Does higher kPa always mean better suction?",
        a: "No. Airflow, floor-head design, sealing and motor efficiency all matter, and brands do not measure kPa the same way. Use the figure as a rough comparison and look at runtime, weight and recent buyer feedback.",
      },
      {
        q: "Are any vacuums here sold without a battery?",
        a: "Some listings are designed for power-tool battery platforms or may be sold as a bare tool. Read the title and specifications to confirm whether a battery and charger are included before ordering.",
      },
      {
        q: "How often should I clean the filter?",
        a: "Check the filter after a few uses and wash it when suction drops or dust builds up. Let washable filters dry fully before reinstalling, and replace them when they stay clogged or damaged.",
      },
    ],
    guideSlugs: ["best-vacuums-under-300", "robot-vacuum-maintenance-checklist"],
    relatedCategories: ["cleaning-organization", "home-office", "smart-home"],
  },
};
