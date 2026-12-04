import CategoryListingPage from "@/components/events/CategoryListingPage";

export default function ConcertsPage() {
  return (
    <CategoryListingPage
      categorySlug="concerts"
      title="Concerts"
      subtitle="Live music & performances"
      icon="🎵"
      gradientClass="from-pink-900/50 to-red-900/50"
      badgeVariant="coral"
    />
  );
}
