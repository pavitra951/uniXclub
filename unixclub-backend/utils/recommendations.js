const tokenize = (value = "") =>
  String(value)
    .toLowerCase()
    .split(/[^a-z0-9]+/)
    .filter(Boolean);

const buildStudentProfileTokens = (student) => [
  ...(student.interests || []),
  ...(student.skills || []),
  ...(student.achievements || []),
  student.branch,
  student.year,
  student.motivation,
  student.experience,
  student.contribution,
].flatMap(tokenize);

const scoreClubForStudent = (club, studentTokens) => {
  const clubTokens = [
    club.name,
    club.fullName,
    club.tagline,
    club.description,
    club.longDescription,
    ...(club.benefits || []),
  ].flatMap(tokenize);

  const uniqueStudentTokens = [...new Set(studentTokens)];
  const overlap = uniqueStudentTokens.filter((token) => clubTokens.includes(token));
  return overlap.length;
};

const buildRecommendations = (student, clubs = []) => {
  const studentTokens = buildStudentProfileTokens(student);
  return clubs
    .map((club) => ({
      ...club,
      recommendationScore: scoreClubForStudent(club, studentTokens),
    }))
    .sort((a, b) => b.recommendationScore - a.recommendationScore || (b.members || 0) - (a.members || 0))
    .slice(0, 4);
};

module.exports = {
  buildRecommendations,
};
