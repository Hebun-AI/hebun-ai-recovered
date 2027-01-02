import { PageHeader } from "@/components/layout/page-header";
import { Badge } from "@/components/ui/badge";
import { OrganizationOverview } from "@/components/organization-domain/organization-overview";
import { DepartmentsPanel, ReportingAndBusinessUnits } from "@/components/organization-domain/organization-structure";
import { EnterpriseRelationshipsPanel, RolesAndResponsibilities } from "@/components/organization-domain/organization-ownership";
import { AuthoritativeOrganizationPanel } from "@/components/organization-domain/authoritative-organization";
import { DepartmentStructurePanel } from "@/components/organization-domain/department-structure";
import { DepartmentalPlacementPanel } from "@/components/organization-domain/departmental-placement";
import { PeopleRegisterPanel } from "@/components/organization-domain/people-register";
import { DepartmentCompositionPanel } from "@/components/organization-domain/department-composition";
import { organizationalDemoDataPermitted } from "@/features/mock-surface-gating/gate.server";
import { getOrganizationProjection } from "@/features/enterprise-projection-providers";
import { readOrganizationAuthority } from "@/features/organization-authority/read-organization.server";
import { resolveTenantContext } from "@/features/auth-runtime/request-session.server";
import {
  readSelectableMembers,
  resolveHumanLabels,
  type HumanLabel,
  type SelectableMembersRead,
} from "@/features/auth-runtime/human-label-read.server";
import {
  readPlacementRegister,
  type PlacementRegister,
} from "@/features/organization-authority/read-placement.server";
import {
  readPeopleRegister,
  type PeopleRegister,
} from "@/features/auth-runtime/people-register-read.server";
/*
 * ORG-1 — the work register, read here for the FIRST time on this page. It is the fourth authority
 * the department composition needs, and it is read exactly as the other three are: through its own
 * released seam, with its own availability, composed beside them and never merged into any of them.
 */
import { readWorkRegister, type WorkRegister } from "@/features/organizational-work/read-work.server";

/*
 * L3 — THIS PAGE NOW HAS TWO SECTIONS AND THEY ARE NOT THE SAME KIND OF THING.
 *
 * The first is the Organization Authority: durable rows, tenant-resolved server-side, unavailable
 * when it cannot answer. The rest is the released mock projection this page has always rendered,
 * disclosed since L1 and left exactly as it was — L3 neither promotes it to truth nor removes it.
 *
 * THE TENANT IS RESOLVED HERE, ON THE SERVER. `resolveTenantContext()` takes no argument, so there
 * is no parameter through which this page could name a different organization, and the read seams it
 * calls have no organization parameter either. This page adds no authority.
 *
 * ── HUMAN LEGIBILITY REACH — TWO READS, COMPOSED, NEVER MERGED ───────────────
 *
 * The structure and the people who may be named in it come from DIFFERENT authorities and are read
 * separately here rather than joined inside either one. OSA stays authoritative for the department
 * and for the owner IDENTIFIER; Identity stays authoritative for what that identifier is called.
 * Nothing merges them into a record: `DepartmentView` gains no label field, no label is persisted,
 * and this page hands the surface two independent answers to hold side by side.
 *
 * The two legibility reads have deliberately different predicates and both are the projection's own
 * business, not this page's: the picker offers ACTIVE members, while the label resolution answers
 * for ids the structure already names even when that person has since left. Both are gated on this
 * organization's existing Governance authority and both fail closed to "unavailable" — which the
 * surface renders as the identifier, never as an invented name.
 */

export default async function OrganizationDomainPage() {
  const tenant = await resolveTenantContext();
  /* EXPERIENCE-2-T1A: the invented projection is read and drawn only in the demo shell. */
  const organization = organizationalDemoDataPermitted() ? await getOrganizationProjection() : null;
  const authoritative = await readOrganizationAuthority(tenant);

  /*
   * Only asked when there is a structure to be legible ABOUT. An unavailable structure renders no
   * ownership control and names no owner, so neither read would have a consumer.
   */
  let members: SelectableMembersRead = { status: "unavailable", reason: "authority-unavailable" };
  let ownerLabels: readonly HumanLabel[] = [];
  let placements: PlacementRegister = { status: "unavailable", detail: "" };
  let placedNames: readonly HumanLabel[] = [];
  if (authoritative.status === "available" && authoritative.organization.structure.status === "available") {
    members = await readSelectableMembers(tenant);
    const ownerIds = authoritative.organization.structure.departments
      .map((department) => department.owner?.actorId)
      .filter((id): id is string => Boolean(id));
    const resolved = await resolveHumanLabels(tenant, ownerIds);
    ownerLabels = [...resolved].map(([userId, label]) => ({ userId, label }));

    /*
     * ── AND WHO WORKS WHERE ───────────────────────────────────────────────────
     *
     * A THIRD independent read, composed here and never joined inside any of the others. The
     * placement authority stays authoritative for the placement and for the human IDENTIFIER;
     * Identity stays authoritative for what that identifier is called. `PlacementView` gains no
     * label field and no name is persisted anywhere.
     *
     * The names are resolved with the SAME released product read the owner labels use, deliberately:
     * this is a server-rendered surface for the organization's own authorized human, where an
     * address is a true and useful answer. The PROVIDER-SAFE read is what the Heby projection uses,
     * because that value leaves the process.
     *
     *     UI LEGIBILITY != MODEL PROVIDER DISCLOSURE
     */
    placements = await readPlacementRegister(tenant);
    if (placements.status === "available" && placements.placements.length > 0) {
      const placedIds = placements.placements.map((placement) => placement.userId);
      const placedResolved = await resolveHumanLabels(tenant, placedIds);
      placedNames = [...placedResolved].map(([userId, label]) => ({ userId, label }));
    }
  }

  /*
   * ── AND WHO IS IN THIS ORGANIZATION AT ALL ───────────────────────────────────
   *
   * A FOURTH independent read, and deliberately OUTSIDE the structure branch above: who belongs to
   * this organization does not depend on whether it has recorded any departments, and gating it on
   * the structure would make an organization with no departments look like an organization with no
   * people. The register carries its own unavailable state and the panel renders it.
   *
   * Its names use the SAME released product read the owner and placement labels use — this is a
   * server-rendered surface for the organization's own authorized human, where an address is a true
   * and useful answer. The PROVIDER-SAFE read is what the Heby projection uses, because that value
   * leaves the process.
   *
   *     UI LEGIBILITY != MODEL PROVIDER DISCLOSURE
   */
  const people: PeopleRegister = await readPeopleRegister(tenant);
  /*
   * ORG-1. Read unconditionally and contained like the rest: an unreadable work register must not
   * make the departments look like they carry no work, and the composition panel says so itself.
   */
  const work: WorkRegister = await readWorkRegister(tenant);
  let peopleNames: readonly HumanLabel[] = [];
  if (people.status === "available" && people.people.length > 0) {
    const peopleIds = people.people.map((person) => person.userId);
    const peopleResolved = await resolveHumanLabels(tenant, peopleIds);
    peopleNames = [...peopleResolved].map(([userId, label]) => ({ userId, label }));
  }

  /*
   * ORG-1 — the labels the COMPOSITION needs, which is the union of the three sets already resolved
   * above: department owners, placed humans, and members. Deduped so one identifier is asked about
   * once, and composed here rather than inside any register — no view gains a label field.
   */
  const compositionLabels: readonly HumanLabel[] = [
    ...new Map(
      [...ownerLabels, ...placedNames, ...peopleNames].map((entry) => [entry.userId, entry]),
    ).values(),
  ];

  return (
    <>
      <PageHeader
        title="Organization"
        context="Your departments, who leads them, who works in them, and the people in this organization."
        action={
          organization ? <Badge variant="neutral">Mock projection</Badge> : undefined
        }
      />
      <div className="space-y-6">
        <AuthoritativeOrganizationPanel read={authoritative} />
        {/*
          * OSA-1. The structural authority's own surface, ABOVE the disclosure line, because every
          * row it renders is durable. It is deliberately adjacent to `AuthoritativeOrganizationPanel`
          * and deliberately far from `DepartmentsPanel` below, which is the released mock: a reader
          * must never be choosing between two controls that both look like "create a department".
          */}
        {authoritative.status === "available" ? (
          <DepartmentStructurePanel
            structure={authoritative.organization.structure}
            members={members}
            ownerLabels={ownerLabels}
          />
        ) : null}
        {/*
          * WHO WORKS WHERE. Directly beneath the structure it refers to, and still ABOVE the
          * disclosure line, because every row it renders is durable.
          */}
        {authoritative.status === "available" ? (
          <DepartmentalPlacementPanel
            register={placements}
            structure={authoritative.organization.structure}
            members={members}
            placedNames={placedNames}
          />
        ) : null}
        {/*
          * WHO IS IN THIS ORGANIZATION. Beneath the placements it is composed with, and still ABOVE
          * the disclosure line, because every row it renders is durable. Rendered unconditionally:
          * this register does not depend on the structural authority having answered.
          */}
        <PeopleRegisterPanel register={people} names={peopleNames} placements={placements} />
        {/*
          * ORG-1. The three panels above each answer about ONE authority; this one answers "what is
          * this department?" by putting their answers side by side. It is last of the durable
          * panels and still ABOVE the disclosure line, because every fact it shows is durable.
          */}
        {authoritative.status === "available" ? (
          <DepartmentCompositionPanel
            structure={authoritative.organization.structure}
            placements={placements}
            work={work}
            labels={compositionLabels}
          />
        ) : null}
        {organization ? (
          <>
        <p className="text-xs leading-5 text-fg-secondary">
          Everything below this line is an illustrative mock projection. It is not connected to any
          live system and Hebun does not vouch for it.
        </p>
        <OrganizationOverview items={organization.readiness} />
        <DepartmentsPanel items={organization.departments} />
        <ReportingAndBusinessUnits reporting={organization.reportingRelationships} units={organization.businessUnits} />
        <RolesAndResponsibilities roles={organization.roles} overlaps={organization.responsibilities} />
        <EnterpriseRelationshipsPanel items={organization.relationships} />
          </>
        ) : null}
      </div>
    </>
  );
}
