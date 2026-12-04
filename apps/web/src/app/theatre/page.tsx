import CategoryListingPage from "@/components/events/CategoryListingPage";

export default function TheatrePage() {
  return (
    <CategoryListingPage
      categorySlug="theatre"
      title="Theatre"
      subtitle="Stage performances & plays"
      icon="🎭"
      gradientClass="from-amber-900/50 to-orange-900/50"
      badgeVariant="warning"
    />
  );
}
