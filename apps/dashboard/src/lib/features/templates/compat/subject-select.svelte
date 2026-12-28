<script lang="ts">
let {
  id = "",
  value = $bindable<string | null>(null),
  showAllOption: _showAllOption = false,
  allOptionLabel = "",
  onchange,
}: {
  id?: string;
  value?: string | null;
  showAllOption?: boolean;
  allOptionLabel?: string;
  onchange?: (subjectId: string | null) => void;
} = $props();
</script>
