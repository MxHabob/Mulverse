<script lang="ts">
import { page } from "$app/state";
import TemplateStudio from "#lib/features/templates/template-studio.svelte";
</script>

<TemplateStudio mode="editorial" postId={page.params.postId} />
