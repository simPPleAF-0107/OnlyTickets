import CategoryListingPage from "@/components/events/CategoryListingPage";

export default function SportsPage() {
  return (
    <CategoryListingPage
      categorySlug="sports"
      title="Sports"
      subtitle="Live matches & tournaments"
      icon="⚽"
      gradientClass="from-green-900/50 to-emerald-900/50"
      badgeVariant="success"
    />
  );
}
