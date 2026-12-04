"use client";

import { SwipeDeck, type SwipeDeckItem } from "@/components/motion/swipe-deck";

type Stay = SwipeDeckItem & {
  place: string;
  price: string;
  image: string;
  alt: string;
};

const stays: Stay[] = [
  {
    id: "lake-cabin",
    label: "Lake Cabin",
    place: "Lofoten, Norway",
    price: "$180 night",
    image:
      "https://images.unsplash.com/photo-1470770841072-f978cf4d019e?auto=format&fit=crop&w=720&h=960&q=80",
    alt: "A lakeside cabin beneath mountains, reflected in the water",
  },
  {
    id: "studio-loft",
    label: "Studio Loft",
    place: "Lisbon, Portugal",
    price: "$95 night",
    image:
      "https://images.unsplash.com/photo-1497366754035-f200968a6e72?auto=format&fit=crop&w=720&h=960&q=80",
    alt: "Bright open-plan studio with long desks and plants",
  },
  {
    id: "concrete-house",
    label: "Concrete House",
    place: "Valencia, Spain",
    price: "$240 night",
    image:
      "https://images.unsplash.com/photo-1511818966892-d7d671e672a2?auto=format&fit=crop&w=720&h=960&q=80",
    alt: "Sculptural architecture",
  },
  {
    id: "valley-retreat",
    label: "Valley Retreat",
    place: "Dolomites, Italy",
    price: "$160 night",
    image:
      "https://images.unsplash.com/photo-1500530855697-b586d89ba3ee?auto=format&fit=crop&w=720&h=960&q=80",
    alt: "Open landscape",
  },
];

export function SwipeDeckPreview() {
  return (
    <SwipeDeck
      items={stays}
      sound
      renderCard={(stay) => (
        <div className="relative size-full">
          <img
            src={stay.image}
            alt={stay.alt}
            draggable={false}
            className="size-full object-cover"
          />
          <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/70 to-transparent p-4 pt-12 text-white">
            <p className="font-semibold text-base">{stay.label}</p>
            <p className="text-sm text-white/80">
              {stay.place} · {stay.price}
            </p>
          </div>
        </div>
      )}
    />
  );
}
