/* ═══════════════════════════════════════════════════════
   services/search.js — SerpAPI LinkedIn X-Ray Search
   ═══════════════════════════════════════════════════════
   Uses SerpAPI (serpapi.com) to search Google's index
   of LinkedIn profiles. Free tier: 100 searches/month.
   ═══════════════════════════════════════════════════════ */

const SERP_API_KEY = process.env.SERP_API_KEY;

if (SERP_API_KEY) {
  console.log('  ✓ SerpAPI configured (key: ' + SERP_API_KEY.slice(0, 8) + '...)');
} else {
  console.log('  ⚠ SerpAPI not configured — discover will use mock data');
  console.log('    Add SERP_API_KEY to your .env (get one at serpapi.com)');
}

async function searchLinkedIn({ role, company, location, keywords, count }) {
  count = count || 5;

  if (!SERP_API_KEY) {
    return getMockResults(role, company, location);
  }

  var query = 'site:linkedin.com/in';
  if (role)     query += ' "' + role + '"';
  if (company)  query += ' "' + company + '"';
  if (location) query += ' "' + location + '"';
  if (keywords) query += ' ' + keywords;

  console.log('  🔍 SerpAPI Search: ' + query);

  var url = 'https://serpapi.com/search.json'
    + '?engine=google'
    + '&q=' + encodeURIComponent(query)
    + '&num=' + Math.min(count, 10)
    + '&api_key=' + SERP_API_KEY;

  try {
    var res = await fetch(url);
    var data = await res.json();

    if (data.error) {
      console.error('  ✗ SerpAPI error: ' + data.error);
      return getMockResults(role, company, location);
    }

    var results = data.organic_results || [];

    if (results.length === 0) {
      console.log('  → No results, trying broader query...');
      if (company) {
        return searchLinkedIn({ role: role, location: location, count: count });
      }
      return [];
    }

    console.log('  ✓ SerpAPI returned ' + results.length + ' results');
    var parsed = results.map(function(item) { return parseSerpResult(item); }).filter(Boolean);
    console.log('  ✓ Parsed ' + parsed.length + ' LinkedIn profiles');
    return parsed;
  } catch (err) {
    console.error('  ✗ SerpAPI fetch error:', err.message);
    return getMockResults(role, company, location);
  }
}

function parseSerpResult(item) {
  var title = item.title || '';
  var snippet = item.snippet || '';
  var link = item.link || '';

  if (!link.includes('linkedin.com/in/')) return null;

  var cleanTitle = title.replace(/\s*[\|·]\s*LinkedIn\s*$/i, '').trim();
  var titleParts = cleanTitle.split(/\s*[-–—]\s*/);
  var name = (titleParts[0] || '').trim();

  if (!name || name.length < 2 || name.length > 40) return null;
  if (name.includes('/') || name.includes('http')) return null;

  var role = titleParts.slice(1).join(' · ').trim() || 'Professional';
  var nameParts = name.split(' ').filter(function(w) { return w.length > 0; });
  var initials = nameParts.length >= 2
    ? (nameParts[0][0] + nameParts[nameParts.length - 1][0]).toUpperCase()
    : name.substring(0, 2).toUpperCase();

  return {
    name: name,
    initials: initials,
    role: role || 'Professional',
    linkedinUrl: link,
    snippet: (snippet || '').replace(/\n/g, ' ').replace(/\s+/g, ' ').trim().substring(0, 200),
    source: 'linkedin_xray',
  };
}

function buildSearchFromProfile(userProfile, goalTitle) {
  var course = userProfile.course || '';
  var companies = userProfile.companies || [];
  var goal = (goalTitle || '').toLowerCase();

  var roleMap = {
    'computer science': ['Software Engineer', 'Data Scientist', 'Product Manager'],
    'software engineering': ['Software Engineer', 'Engineering Manager', 'DevOps Engineer'],
    'data science': ['Data Scientist', 'ML Engineer', 'Data Analyst'],
    'medicine': ['Doctor', 'Medical Officer', 'Health Researcher'],
    'law': ['Lawyer', 'Legal Counsel', 'Compliance Officer'],
    'accounting': ['Accountant', 'Financial Analyst', 'Auditor'],
    'economics': ['Economist', 'Financial Analyst', 'Strategy Consultant'],
    'marketing': ['Marketing Director', 'Brand Strategist', 'Growth Lead'],
    'architecture': ['Architect', 'Design Lead', 'Urban Planner'],
    'electrical engineering': ['Electrical Engineer', 'Power Systems Engineer', 'Hardware Engineer'],
    'mechanical engineering': ['Mechanical Engineer', 'Project Engineer', 'Operations Manager'],
    'pharmacy': ['Pharmacist', 'Clinical Researcher', 'Regulatory Affairs'],
    'mass communication': ['Journalist', 'Media Manager', 'Content Strategist'],
    'civil engineering': ['Civil Engineer', 'Project Manager', 'Structural Engineer'],
    'petroleum engineering': ['Petroleum Engineer', 'Reservoir Engineer', 'Drilling Engineer'],
  };

  var courseKey = Object.keys(roleMap).find(function(k) {
    return course.toLowerCase().includes(k);
  });
  var roles = courseKey ? roleMap[courseKey] : ['Professional', 'Manager'];

  var targetRoles = roles;
  if (goal.includes('internship') || goal.includes('intern')) {
    targetRoles = roles.concat(['Recruiter', 'Talent Acquisition']);
  }
  if (goal.includes('scholarship')) {
    targetRoles = ['Professor', 'Academic', 'Research Fellow', 'Admissions'];
  }
  if (goal.includes('startup')) {
    targetRoles = ['Founder', 'CTO', 'Venture Capital', 'Startup Advisor'];
  }

  return { roles: targetRoles, companies: companies, location: 'Nigeria' };
}

async function discoverProfessionals(userProfile, goalTitle, maxResults) {
  maxResults = maxResults || 6;
  var config = buildSearchFromProfile(userProfile, goalTitle);
  var allResults = [];
  var seenNames = new Set();

  console.log('  📋 Discover: roles=[' + config.roles.slice(0,3).join(', ') + '], companies=[' + config.companies.slice(0,3).join(', ') + ']');

  var searchRoles = config.roles.slice(0, 2);
  // Use fewer company-specific searches to conserve API calls (100/month free)
  var searchCompanies = config.companies.length > 0 ? config.companies.slice(0, 2) : [''];

  for (var i = 0; i < searchRoles.length; i++) {
    for (var j = 0; j < searchCompanies.length; j++) {
      var results = await searchLinkedIn({
        role: searchRoles[i],
        company: searchCompanies[j] || undefined,
        location: config.location,
        count: 5,
      });

      for (var k = 0; k < results.length; k++) {
        var r = results[k];
        var key = r.name.toLowerCase();
        if (!seenNames.has(key)) {
          seenNames.add(key);
          allResults.push(Object.assign({}, r, {
            searchRole: searchRoles[i],
            searchCompany: searchCompanies[j]
          }));
        }
      }

      // Small delay between API calls
      await new Promise(function(resolve) { setTimeout(resolve, 300); });
    }
  }

  console.log('  ✓ Discover found ' + allResults.length + ' unique professionals');
  return allResults.slice(0, maxResults);
}

function getMockResults(role, company, location) {
  return [
    { name: 'Tunde Adeyemo', initials: 'TA', role: (role || 'Software Engineer') + ' at ' + (company || 'Google Nigeria'), linkedinUrl: 'https://linkedin.com/in/tunde-adeyemo', snippet: 'Experienced engineer passionate about mentoring the next generation of African tech talent.', source: 'mock' },
    { name: 'Ngozi Okafor', initials: 'NO', role: 'Senior ' + (role || 'Engineer') + ' at ' + (company || 'Microsoft'), linkedinUrl: 'https://linkedin.com/in/ngozi-okafor', snippet: 'Building products that serve millions across Africa. Open to connecting with ambitious students.', source: 'mock' },
    { name: 'Emeka Nwankwo', initials: 'EN', role: (role || 'Tech Lead') + ' at ' + (company || 'Flutterwave'), linkedinUrl: 'https://linkedin.com/in/emeka-nwankwo', snippet: 'Former UNILAG student. Believes in paying it forward through mentorship.', source: 'mock' },
    { name: 'Aisha Bello', initials: 'AB', role: (role || 'Recruiter') + ' at ' + (company || 'Meta'), linkedinUrl: 'https://linkedin.com/in/aisha-bello', snippet: 'Actively hiring for internship roles across Africa. DMs open for students.', source: 'mock' },
    { name: 'Chidi Eze', initials: 'CE', role: (role || 'Data Scientist') + ' at ' + (company || 'Andela'), linkedinUrl: 'https://linkedin.com/in/chidi-eze', snippet: 'Mentored 20+ students into their first tech roles. Ask me anything.', source: 'mock' },
  ];
}

module.exports = {
  searchLinkedIn: searchLinkedIn,
  discoverProfessionals: discoverProfessionals,
  buildSearchFromProfile: buildSearchFromProfile
};
