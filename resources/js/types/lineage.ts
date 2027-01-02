export interface AuthUser {
    id: number;
    name: string;
    email: string;
    is_superadmin?: boolean;
}

export interface FlashMessages {
    success?: string | null;
    error?: string | null;
    status?: string | null;
    created_person_id?: number | null;
    generated_share_url?: string | null;
}

export interface MapConfig {
    lightUrl: string;
    darkUrl: string;
    attribution: string;
}

export interface ActiveAnnouncement {
    id: number;
    title: string;
    message: string;
    priority: 'info' | 'celebration' | 'urgent';
    is_read: boolean;
    created_at: string | null;
}

export interface SharedPageProps {
    auth: {
        user: AuthUser | null;
    };
    announcements?: {
        active: ActiveAnnouncement[];
        unread_count: number;
    };
    flash: FlashMessages;
    mapConfig: MapConfig;
    errors: Record<string, string>;
    [key: string]: unknown;
}

export interface DashboardTreeSummary {
    id: number;
    name: string;
    description: string | null;
    slug: string;
    role: 'owner' | 'editor' | 'viewer';
    owner_name?: string;
    visibility: 'private' | 'link_only';
    people_count: number;
    media_count: number;
    updated_at: string | null;
}

export interface WorkspaceTree {
    id: number;
    name: string;
    description: string | null;
    slug: string;
    root_person_id: number | null;
    visibility: 'private' | 'link_only';
    has_share_link: boolean;
    allow_ancestor_matching?: boolean;
    allow_registered_view?: boolean;
    role: 'owner' | 'editor' | 'viewer' | 'guest';
    can_edit: boolean;
    is_owner: boolean;
}

export interface AccessibleTreeOption {
    id: number;
    name: string;
    role: 'owner' | 'editor' | 'viewer';
}

export interface PersonNode {
    id: number;
    first_name: string;
    middle_name: string | null;
    last_name: string | null;
    maiden_name: string | null;
    preferred_name: string | null;
    full_name: string;
    display_name: string;
    initials: string;
    gender: string | null;
    birth_date: string | null;
    birth_date_approx: string | null;
    birth_year: number | null;
    birth_place: string | null;
    birth_lat: number | null;
    birth_lng: number | null;
    death_date: string | null;
    death_date_approx: string | null;
    death_year: number | null;
    death_place: string | null;
    is_living: boolean | null;
    is_masked: boolean;
    lifespan: string;
    occupation: string | null;
    portrait_url: string | null;
    generation: number;
    branch: 'root' | 'paternal' | 'maternal' | 'other';
}

export type SpouseStatus = 'married' | 'separated' | 'divorced' | 'widowed';

export interface RelationshipEdge {
    id: number;
    person_id: number;
    related_person_id: number;
    type: 'parent_child' | 'spouse';
    status?: SpouseStatus | null;
    marriage_date: string | null;
    marriage_date_approx: string | null;
    marriage_place: string | null;
    end_date?: string | null;
    end_date_approx?: string | null;
}

export interface LifeEventItem {
    id: number;
    title: string;
    event_type: 'birth' | 'education' | 'marriage' | 'migration' | 'career' | 'military' | 'death' | 'milestone';
    event_date: string | null;
    event_year: number | null;
    date_approx: string | null;
    display_date: string;
    location: string | null;
    latitude: number | null;
    longitude: number | null;
    description: string | null;
}

export interface StoryItem {
    id: number;
    title: string;
    author_name: string;
    content: string;
    created_at: string | null;
}

export interface MediaItemRecord {
    id: number;
    title: string;
    caption: string | null;
    media_type: 'photo' | 'document' | 'certificate';
    mime_type: string;
    file_size?: number;
    original_filename?: string;
    year: number | null;
    location: string | null;
    album: string;
    file_url: string;
    thumbnail_url: string | null;
    tagged_people: Array<{ id: number; full_name: string }>;
    created_at?: string | null;
}

export interface PersonProfilePayload {
    person: PersonNode & {
        death_lat: number | null;
        death_lng: number | null;
        biography: string | null;
        age: number | null;
        is_root: boolean;
        full_portrait_url: string | null;
    };
    parents: Array<{ relationship_id: number; person: PersonNode }>;
    spouses: Array<{
        relationship_id: number;
        person: PersonNode;
        status?: SpouseStatus | null;
        marriage_date: string | null;
        marriage_date_approx: string | null;
        marriage_place: string | null;
        end_date?: string | null;
        end_date_approx?: string | null;
        notes: string | null;
    }>;
    siblings: PersonNode[];
    children: Array<{ relationship_id: number; person: PersonNode }>;
    life_events: LifeEventItem[];
    stories: StoryItem[];
    media_items: MediaItemRecord[];
    deletion_impact: {
        relationships_count: number;
        events_count: number;
        stories_count: number;
        media_tags_count: number;
        is_root: boolean;
    } | null;
}

export interface TimelineEntry {
    id: string;
    source: string;
    event_type: string;
    title: string;
    display_date: string;
    year: number | null;
    sort_date: string | null;
    location: string | null;
    description: string | null;
    generation: number;
    people: Array<{ id: number; full_name: string }>;
}

export interface MapLocationItem {
    id: string;
    person_id: number;
    person_name: string;
    event_type: string;
    title: string;
    location: string;
    latitude: number | null;
    longitude: number | null;
    year: number | null;
    display_date: string;
    generation: number;
    branch: string;
    has_coordinates: boolean;
}

export interface MapMigrationPath {
    id: string;
    person_id: number;
    person_name: string;
    generation: number;
    branch: string;
    points: Array<{
        lat: number;
        lng: number;
        label: string;
        year: number | null;
        sort_date: string;
    }>;
}

export interface MapBirthplaceComparison {
    id: string;
    parent_id: number;
    parent_name: string;
    child_id: number;
    child_name: string;
    from: { lat: number; lng: number; label: string | null };
    to: { lat: number; lng: number; label: string | null };
    generation: number;
    branch: string;
}

export interface MapPayload {
    markers: MapLocationItem[];
    migration_paths: MapMigrationPath[];
    birthplace_comparisons: MapBirthplaceComparison[];
    locations_list: MapLocationItem[];
    guest_restricted: boolean;
}

export interface DirectoryStats {
    total_members: number;
    generations_spanned: number;
    living_members: number;
    earliest_birth_year: number | null;
    common_surnames: Array<{ name: string; count: number }>;
    common_locations: Array<{ name: string; count: number }>;
}

export interface SearchResults {
    people: Array<{
        id: number;
        full_name: string;
        maiden_name: string | null;
        preferred_name: string | null;
        lifespan: string;
        birth_place: string | null;
    }>;
    stories: Array<{
        id: number;
        person_id: number;
        person_name: string | null;
        title: string;
        author_name: string;
    }>;
    media: Array<{
        id: number;
        title: string;
        media_type: string;
        year: number | null;
        album: string;
    }>;
}

export interface CollaboratorRecord {
    id: number;
    name: string;
    email: string;
    role: 'owner' | 'editor' | 'viewer';
    is_owner: boolean;
}

export interface WorkspacePageProps extends SharedPageProps {
    tree: WorkspaceTree;
    accessibleTrees: AccessibleTreeOption[];
    guestMode: boolean;
    shareToken: string | null;
    initialPersonId: number | null;
}
