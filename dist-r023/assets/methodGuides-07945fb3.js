const e=`La méthode des couches, souvent appelée « Beginner’s Method » ou « Layer by Layer », est l’une des méthodes les plus accessibles pour apprendre à résoudre un Rubik’s Cube 3×3. Son principe est simple : au lieu d’essayer de résoudre plusieurs éléments simultanément, on construit progressivement le cube de bas en haut. On commence par résoudre une première couche complète, puis la deuxième, et enfin la dernière couche. Cette approche demande davantage de mouvements qu’une méthode avancée comme CFOP, mais elle a l’avantage de nécessiter beaucoup moins de formules et de permettre au débutant de comprendre progressivement la logique du cube.\r
\r
Avant d’apprendre les algorithmes, il est important de comprendre la structure du Rubik’s Cube. Un cube 3×3 est composé de plusieurs types de pièces : les centres, les arêtes et les coins. Les centres possèdent une seule couleur et servent de référence pour déterminer la couleur de chaque face. Les arêtes possèdent deux couleurs et doivent toujours se retrouver entre les deux centres correspondants. Les coins possèdent trois couleurs et doivent être placés à l’intersection des trois centres correspondants. Par exemple, le coin blanc-rouge-vert doit obligatoirement se trouver entre les centres blanc, rouge et vert.\r
\r
Les centres jouent donc un rôle essentiel dans la résolution. Contrairement aux autres pièces, ils ne changent pas de position les uns par rapport aux autres lorsque l’on mélange le cube. Cela signifie que résoudre une face ne consiste pas simplement à obtenir neuf autocollants de la même couleur. Il faut également que les pièces de cette face soient correctement alignées avec les centres des faces voisines. C’est pour cette raison qu’une « face blanche » qui semble parfaite mais dont les couleurs latérales ne correspondent pas aux centres n’est pas réellement résolue.\r
\r
## Notation des mouvements\r
\r
La première chose à apprendre est donc la notation des mouvements. Chaque lettre représente une face entière du cube que l’on fait pivoter. R signifie « Right », donc la face droite ; L signifie « Left », la face gauche ; U signifie « Up », la face du haut ; D signifie « Down », la face du bas ; F signifie « Front », la face avant ; et B signifie « Back », la face arrière. Lorsque l’on rencontre une lettre seule, par exemple R, on effectue un quart de tour de cette face dans le sens horaire lorsqu’on regarde directement cette face. Une apostrophe indique le mouvement inverse : R’ signifie donc tourner la face droite dans le sens antihoraire. Enfin, le chiffre 2 indique une rotation de 180 degrés : R2 signifie donc effectuer deux quarts de tour de la face droite.\r
\r
Il est important de comprendre qu’un mouvement comme R ne signifie absolument pas que l’on déplace uniquement une pièce située à droite. On fait tourner toute la face droite, ce qui déplace simultanément plusieurs coins et arêtes. Cette caractéristique est fondamentale dans le fonctionnement du Rubik’s Cube : chaque algorithme est une succession de rotations permettant de déplacer certaines pièces tout en conservant, ou en reconstruisant, une partie du travail déjà réalisé.\r
\r
## Croix blanche\r
\r
La résolution commence généralement par la croix blanche. L’objectif est de placer les quatre arêtes contenant du blanc autour du centre blanc. Cependant, il ne suffit pas que les quatre autocollants blancs forment visuellement une croix. Chaque arête doit également être alignée avec son deuxième centre. Par exemple, l’arête blanc-vert doit être située entre le centre blanc et le centre vert. De la même manière, l’arête blanc-rouge doit correspondre aux centres blanc et rouge. Une croix blanche dont les couleurs latérales sont décalées est donc incorrecte, même si elle semble parfaitement blanche lorsqu’on regarde la face de dessus.\r
\r
Pour faciliter cette première étape, les débutants peuvent utiliser la technique de la « marguerite ». Elle consiste à placer les quatre arêtes blanches autour du centre jaune, de manière à former une sorte de fleur ou de marguerite. Une fois ces quatre arêtes réunies autour du centre jaune, on aligne successivement leur deuxième couleur avec le centre de la même couleur sur les faces latérales. Lorsque l’alignement est correct, on effectue une rotation de 180 degrés de la face correspondante afin de faire descendre l’arête dans la croix blanche. On répète cette opération pour les quatre arêtes jusqu’à obtenir une croix blanche correctement alignée avec les quatre centres latéraux.\r
\r
## Coins de la première couche\r
\r
Une fois la croix terminée, il faut placer les quatre coins blancs. Chaque coin doit être placé entre les trois centres correspondant à ses trois couleurs. Par exemple, le coin blanc-vert-rouge doit être placé entre les centres blanc, vert et rouge. Cette étape permet de terminer entièrement la première couche.\r
\r
L’un des algorithmes les plus importants pour cette étape est R U R’ U’. Il est souvent appelé « Sexy Move ». Malgré son nom particulier, il s’agit simplement d’une courte séquence de mouvements extrêmement utile. Son intérêt vient du fait qu’elle permet de manipuler un coin tout en conservant une grande partie du travail déjà effectué. Le principe consiste à perturber temporairement certaines pièces, à faire entrer ou tourner le coin voulu, puis à reconstruire progressivement la partie qui avait été déplacée.\r
\r
Pour utiliser cette séquence, on place généralement le coin blanc que l’on souhaite insérer dans la position située en bas à droite de la face avant. On effectue ensuite R U R’ U’ plusieurs fois jusqu’à ce que le coin soit correctement placé et orienté. Selon la position initiale du coin, il peut être nécessaire de répéter la séquence une, deux ou trois fois. Il ne faut surtout pas interrompre la séquence simplement parce que le cube semble temporairement plus désordonné : les mouvements sont justement conçus pour créer temporairement ce désordre avant de restaurer les pièces.\r
\r
Lorsque les quatre coins blancs sont correctement placés, la première couche est terminée. Il faut ici faire une distinction importante entre « résoudre une face » et « résoudre une couche ». Une face blanche peut être entièrement blanche alors que les couleurs des côtés sont mal alignées. Une couche réellement résolue doit avoir sa face blanche complète et ses quatre côtés correctement alignés avec leurs centres. Cette distinction devient fondamentale pour la suite, car les étapes suivantes reposent sur une première couche parfaitement construite.\r
\r
## Deuxième couronne\r
\r
La deuxième étape consiste à résoudre la deuxième couronne, c’est-à-dire les quatre arêtes situées entre la première et la dernière couche. À partir de ce moment, il est conseillé de retourner le cube afin d’avoir le blanc en bas et le jaune en haut. La première couche reste ainsi en dessous et peut être protégée pendant toute la résolution de la deuxième couche.\r
\r
Contrairement à la première couche, la deuxième couronne ne contient pas de coins à résoudre. On s’occupe uniquement des arêtes qui ne possèdent pas de jaune. Par exemple, une arête verte-rouge doit être placée entre les centres vert et rouge. On commence par rechercher dans la couche supérieure une arête qui ne contient pas de jaune. On aligne ensuite l’une de ses couleurs avec le centre correspondant situé sur la face avant. Il faut alors déterminer si la deuxième couleur de l’arête doit être envoyée vers la droite ou vers la gauche.\r
\r
Lorsque l’arête doit aller vers la droite, on utilise généralement l’algorithme U R U’ R’ U’ F’ U F. Cette séquence permet de déplacer l’arête vers sa position tout en reconstruisant la première couche après l’insertion. Lorsque l’arête doit aller vers la gauche, on utilise son équivalent U’ L’ U L U F U’ F’. Ces deux formules constituent l’essentiel de la résolution de la deuxième couche avec la méthode débutant.\r
\r
Il peut arriver qu’une arête qui devrait être dans la deuxième couche soit déjà présente dans cette couche mais qu’elle soit mal positionnée ou retournée. Dans ce cas, il ne faut pas essayer de la forcer directement dans la bonne orientation. On utilise simplement l’un des algorithmes d’insertion pour faire sortir cette arête vers la couche supérieure. Elle pourra ensuite être correctement alignée et réinsérée. Cette logique est très importante dans le Rubik’s Cube : lorsqu’une pièce est mal placée, on commence souvent par l’extraire vers une zone de travail avant de la remettre correctement.\r
\r
Une fois les quatre arêtes de la deuxième couronne correctement placées, les deux premières couches sont terminées. Il ne reste plus que la dernière couche, généralement jaune. Cette partie est divisée en plusieurs petites étapes afin d’éviter de demander au débutant de mémoriser un grand nombre d’algorithmes complexes.\r
\r
## Dernière couche\r
\r
La première étape de la dernière couche consiste à construire la croix jaune. À ce stade, les quatre coins jaunes ne sont pas encore importants. On cherche uniquement à obtenir quatre arêtes jaunes autour du centre jaune. Selon l’état du cube, on peut commencer avec seulement un point jaune, une forme en L, une ligne ou déjà une croix partielle. L’algorithme couramment utilisé est F R U R’ U’ F’. Il peut être nécessaire de l’effectuer plusieurs fois, en orientant correctement le cube entre les différentes situations, jusqu’à obtenir la croix jaune.\r
\r
Une fois la croix jaune obtenue, il faut orienter les quatre coins jaunes afin d’obtenir une face supérieure entièrement jaune. C’est à ce moment que le fameux R U R’ U’ revient particulièrement souvent. On place un coin jaune mal orienté dans la position de travail, généralement en haut à droite de la face avant, puis on répète l’algorithme jusqu’à ce que le jaune de ce coin soit orienté vers le haut.\r
\r
Pendant cette opération, il est tout à fait normal que le reste du cube semble complètement mélangé. Il ne faut pas tourner tout le cube pour passer au coin suivant. On tourne uniquement la face supérieure afin d’amener le prochain coin mal orienté dans la même position de travail, puis on répète la procédure. Même si certaines parties semblent temporairement détruites, elles seront restaurées au fur et à mesure que l’on termine l’orientation des différents coins.\r
\r
Lorsque les quatre coins sont orientés, toute la face supérieure est jaune. Cependant, cela ne signifie pas encore que le cube est résolu. Les pièces peuvent être orientées correctement tout en étant situées au mauvais endroit. C’est une distinction fondamentale : l’orientation décrit la manière dont une pièce est tournée, tandis que la permutation décrit sa position par rapport aux autres pièces.\r
\r
Il faut donc maintenant positionner correctement les coins jaunes. On cherche à faire en sorte que chaque coin appartienne réellement à l’intersection des trois centres correspondant à ses couleurs. Par exemple, le coin jaune-vert-rouge doit être placé entre les centres jaune, vert et rouge. Un algorithme couramment utilisé pour cette étape est U R U’ L’ U R’ U’ L. Il permet de faire circuler les coins afin de les amener progressivement à leur emplacement correct, sans détruire leur orientation.\r
\r
La dernière étape consiste à positionner correctement les quatre arêtes jaunes. À ce stade, la face jaune est complète et les coins sont correctement placés, mais les couleurs latérales des arêtes peuvent encore être décalées. Il faut alors utiliser un algorithme de permutation des arêtes afin de faire circuler ces dernières jusqu’à ce qu’elles correspondent toutes aux centres latéraux. Une fois les quatre arêtes correctement positionnées, le Rubik’s Cube est entièrement résolu.\r
\r
## Pourquoi cette méthode\r
\r
La méthode des couches repose donc sur une idée très simple : résoudre progressivement des groupes de pièces sans essayer de résoudre tout le cube simultanément. On commence par construire une fondation solide avec la croix blanche, puis on complète la première couche avec les coins. On résout ensuite uniquement les arêtes de la deuxième couche. Enfin, on s’attaque à la dernière couche en séparant plusieurs problèmes : créer la croix jaune, orienter les coins, positionner les coins, puis positionner les dernières arêtes.\r
\r
Cette méthode est plus longue que les méthodes utilisées par les speedcubers, mais elle est particulièrement adaptée à l’apprentissage. Le nombre de formules à mémoriser est limité et chaque algorithme possède une fonction relativement claire. Le débutant apprend ainsi progressivement à reconnaître les pièces, à comprendre leur position, à distinguer orientation et permutation et à manipuler le cube sans perdre complètement le contrôle de ce qui a déjà été résolu.\r
\r
Par comparaison, la méthode CFOP, très utilisée en speedcubing, sépare la résolution en quatre grandes étapes : Cross, F2L, OLL et PLL. La principale différence vient de F2L, qui permet de résoudre simultanément les coins et les arêtes des deux premières couches au lieu de les traiter séparément comme dans la méthode débutant. CFOP permet donc de réduire considérablement le nombre de mouvements et d'augmenter fortement la vitesse de résolution, mais demande davantage de reconnaissance de situations et de formules à apprendre.\r
\r
La méthode débutant doit donc être considérée comme une porte d’entrée vers le Rubik’s Cube plutôt que comme une méthode destinée à obtenir immédiatement les meilleurs temps. Elle permet de comprendre les mécanismes fondamentaux du cube et constitue une excellente base avant de passer, si on le souhaite, à des méthodes plus rapides comme CFOP, Roux ou ZZ. Une fois la méthode des couches maîtrisée, la transition vers une méthode avancée devient beaucoup plus facile, car les concepts fondamentaux — centres, arêtes, coins, orientation, permutation et algorithmes — sont déjà acquis.\r
`,n=`# CFOP — Cross, F2L, OLL, PLL\r
\r
La méthode CFOP est l’une des méthodes les plus utilisées pour résoudre rapidement un Rubik’s Cube 3×3. Son nom vient de ses quatre grandes étapes : **Cross, F2L, OLL et PLL**. Elle est également souvent appelée « méthode Fridrich », en référence à Jessica Fridrich, qui a largement contribué à sa popularisation dans le monde du speedcubing. Contrairement à la méthode débutant, CFOP ne cherche pas seulement à rendre la résolution facile à apprendre : elle cherche surtout à réduire le nombre de mouvements inutiles, à limiter les pauses entre les étapes et à permettre une résolution extrêmement rapide.\r
\r
La grande différence entre CFOP et la méthode des couches est la manière dont les deux premières couches sont construites. Avec la méthode débutant, on réalise généralement une croix, puis les quatre coins de la première couche, puis les quatre arêtes de la deuxième couche. Les coins et les arêtes sont donc traités séparément. Avec CFOP, on utilise F2L, ou « First Two Layers », pour résoudre simultanément les coins et les arêtes correspondants. Cela permet de construire les deux premières couches en seulement quatre paires de pièces, ce qui réduit fortement le nombre de mouvements nécessaires.\r
\r
La méthode CFOP se divise donc en quatre grandes phases : **Cross → F2L → OLL → PLL**. La Cross construit la fondation du cube. Le F2L résout simultanément les deux premières couches. L’OLL oriente toutes les pièces de la dernière couche afin qu’elles présentent la bonne couleur vers le haut. Enfin, la PLL déplace ces pièces afin qu’elles soient également dans leurs positions définitives. Cette séparation entre orientation et permutation est l’un des principes fondamentaux du speedcubing.\r
\r
## Cross\r
\r
La première étape de CFOP est la Cross, c’est-à-dire la construction d’une croix. En général, les speedcubers choisissent le blanc comme couleur de départ, même si aucune règle ne les oblige à le faire. La différence fondamentale avec la méthode débutant est cependant la position de cette croix pendant la résolution. En CFOP, on construit généralement la croix directement sur la face du dessous.\r
\r
Cette particularité peut sembler étrange au début. Pourquoi construire une croix blanche sous le cube alors qu’on ne peut presque plus la voir ? La raison est que cela permet de garder les quatre emplacements de F2L visibles sur les faces latérales et sur la face supérieure. Une fois la Cross terminée en dessous, le solveur peut regarder directement les coins et les arêtes restants sans avoir à retourner constamment le cube pour vérifier ce qui se passe sous la face blanche.\r
\r
La Cross doit évidemment être correcte sur le plan des couleurs. Comme avec la méthode débutant, il ne suffit pas d’obtenir quatre autocollants blancs formant une croix. Les couleurs latérales des quatre arêtes doivent également être alignées avec les centres correspondants. La différence est que, dans CFOP, le solveur essaie de construire cette croix de manière extrêmement efficace, souvent en environ six à huit mouvements pour une croix bien optimisée.\r
\r
Une autre caractéristique importante de la Cross est qu’elle est idéalement construite **pendant l’inspection**. Avant de commencer officiellement la résolution, le speedcuber dispose d’un temps limité pour observer le cube. Il ne cherche pas seulement à regarder la face blanche : il analyse la position des quatre arêtes nécessaires à la Cross, détermine l’ordre dans lequel il va les placer et essaie déjà d’anticiper les premières paires F2L.\r
\r
C’est là qu’apparaît une différence majeure entre un débutant en CFOP et un pratiquant expérimenté. Le débutant commence généralement à réfléchir une fois le chronomètre lancé. Le speedcuber expérimenté essaie, lui, de planifier une partie de son début de résolution avant même son premier mouvement. La Cross devient donc presque une petite résolution indépendante qu’il prépare mentalement pendant l’inspection.\r
\r
Il faut également comprendre que « Cross » ne signifie pas nécessairement « croix blanche visible en haut ». Lorsque quelqu’un parle de la Cross en CFOP, il parle de la construction d’une croix complète, généralement sur la face du dessous. C’est donc différent de la croix de la dernière couche dans la méthode débutant, où l’on cherche à former une croix jaune sur le dessus.\r
\r
## F2L — First Two Layers\r
\r
Une fois la Cross terminée, on passe au F2L, qui signifie « First Two Layers », ou « premières deux couches ». C’est probablement l’étape qui apporte le gain de temps le plus important lorsqu’on passe de la méthode débutant à CFOP.\r
\r
Dans la méthode débutant, on résout d’abord les coins de la première couche, puis les arêtes de la deuxième couche. Le problème est que ces deux pièces sont pourtant naturellement liées : un coin et une arête appartiennent ensemble à un emplacement de F2L. CFOP exploite cette relation pour résoudre les deux pièces simultanément.\r
\r
Chaque emplacement F2L doit donc recevoir une paire composée d’un coin et d’une arête. Il existe quatre emplacements autour de la Cross, ce qui donne au total quatre paires F2L à résoudre. Une fois les quatre paires correctement insérées, les deux premières couches du cube sont terminées.\r
\r
Prenons un exemple simple. Supposons qu’un emplacement nécessite le coin blanc-rouge-vert et l’arête rouge-vert. Dans la méthode débutant, on aurait pu placer d’abord le coin blanc, puis chercher l’arête rouge-vert et la placer séparément. En F2L, on cherche au contraire à réunir le coin et l’arête, à former une paire, puis à insérer cette paire directement dans son emplacement.\r
\r
C’est cette idée qui constitue le cœur du F2L : **associer un coin et une arête avant de les insérer ensemble**.\r
\r
Au début, le F2L peut être pratiqué de manière presque entièrement intuitive. On identifie le coin et l’arête correspondants, on les « chasse » hors de leurs positions gênantes, on les rapproche, on les associe correctement, puis on insère la paire dans l’emplacement prévu. Cette approche est particulièrement intéressante pour apprendre le fonctionnement du cube, car elle permet de comprendre ce que font les algorithmes plutôt que de mémoriser immédiatement des dizaines de séquences.\r
\r
Le terme « chasser » est souvent utilisé de manière informelle par les cubers pour décrire cette phase. Si le coin et l’arête sont séparés, on manipule les couches du cube afin de les amener dans une position où ils peuvent être associés. Une fois la paire créée, on l’insère dans son emplacement en utilisant quelques mouvements adaptés.\r
\r
Avec l’expérience, on peut progressivement apprendre les différents cas F2L. Il existe de nombreuses configurations possibles selon l’orientation et la position du coin et de l’arête. Au lieu de réfléchir à chaque fois à partir de zéro, le solveur reconnaît alors rapidement une situation et connaît la séquence de mouvements permettant de la résoudre.\r
\r
C’est pour cela que le F2L peut sembler beaucoup plus difficile que la méthode débutant au départ. Il ne s’agit pas seulement de connaître une formule. Il faut apprendre à **reconnaître une situation**, à comprendre où se trouvent les deux pièces d’une paire, à prévoir ce que vont provoquer les mouvements et à éviter de détruire les paires déjà résolues.\r
\r
Le F2L est également l’étape où le concept de **lookahead** devient particulièrement important. Le lookahead signifie littéralement « regarder en avance ». Pendant que le solveur termine une paire F2L, il ne regarde pas uniquement la paire qu’il est en train d’insérer. Il cherche déjà visuellement le coin et l’arête qui constitueront la prochaine paire.\r
\r
L’objectif est donc d’éviter les arrêts entre deux paires. Un débutant peut résoudre une paire, s’arrêter, chercher la suivante, réfléchir, puis recommencer. Un speedcuber cherche au contraire à faire en sorte que la fin d’une paire mène directement au début de la suivante. La fluidité devient alors aussi importante que la vitesse des mouvements.\r
\r
C’est pourquoi apprendre davantage d’algorithmes n’est pas forcément la meilleure manière d’améliorer son temps. Un solveur qui connaît énormément de cas mais qui s’arrête plusieurs secondes entre chaque paire peut être plus lent qu’un solveur connaissant moins de formules mais capable d’enchaîner ses quatre paires sans pause.\r
\r
Le F2L est donc souvent considéré comme l’une des parties les plus importantes à travailler lorsqu’on souhaite progresser sérieusement en CFOP. Une fois que les quatre paires sont correctement insérées, les deux premières couches sont terminées et le cube ressemble à une position presque entièrement construite.\r
\r
## OLL — Orientation of the Last Layer\r
\r
Après la Cross et les quatre paires F2L, il reste uniquement la dernière couche. La troisième étape de CFOP est l’OLL, qui signifie « Orientation of the Last Layer », c’est-à-dire « orientation de la dernière couche ».\r
\r
L’objectif de l’OLL est simple à définir : **toutes les pièces de la dernière couche doivent être orientées correctement**. Si l’on utilise le jaune comme couleur de dernière couche, cela signifie que tous les autocollants jaunes doivent être tournés vers le haut.\r
\r
Il est très important de comprendre ce que signifie « orienter ». Une pièce peut être dans la mauvaise position tout en étant correctement orientée. L’OLL ne cherche donc pas encore à placer chaque pièce à son emplacement définitif. Elle cherche uniquement à faire en sorte que toutes les pièces présentent la bonne couleur sur la face supérieure.\r
\r
Imaginons par exemple que les quatre coins jaunes soient orientés vers le haut, mais que les coins soient mélangés entre eux. La face supérieure peut alors être entièrement jaune alors que le cube n’est pas résolu. L’OLL considère cette situation comme correcte : l’orientation est terminée. C’est la PLL qui s’occupera ensuite de remettre les pièces dans leurs positions respectives.\r
\r
En CFOP complet, il existe **57 cas OLL différents**, chacun correspondant à une configuration particulière de la dernière couche. Pour chaque configuration, le solveur peut apprendre un algorithme permettant d’orienter toutes les pièces en une seule séquence. C’est ce que l’on appelle le « Full OLL ».\r
\r
Cependant, il n’est absolument pas nécessaire d’apprendre les 57 algorithmes pour commencer à utiliser CFOP. Une approche beaucoup plus accessible est le **2-look OLL**. Au lieu de résoudre toute l’orientation en une seule fois, on la divise en deux étapes.\r
\r
La première partie consiste à orienter les arêtes afin de créer la croix de la dernière couleur. La deuxième consiste à orienter les coins afin de rendre toute la face supérieure uniforme. Cette méthode nécessite seulement un petit nombre de formules et constitue une excellente transition entre la méthode débutant et le CFOP complet.\r
\r
Le 2-look OLL est particulièrement intéressant pour les débutants parce qu’il permet d’utiliser la structure de CFOP sans avoir à mémoriser immédiatement 57 cas. On peut donc commencer à travailler le Cross et le F2L tout en conservant une dernière couche relativement simple.\r
\r
Avec le temps, le solveur peut apprendre progressivement les cas supplémentaires d’OLL. Mais il est généralement plus pertinent de travailler d’abord la reconnaissance des cas, la fluidité et le F2L avant de chercher à mémoriser l’intégralité des 57 algorithmes.\r
\r
## PLL — Permutation of the Last Layer\r
\r
Une fois l’OLL terminée, toutes les pièces de la dernière couche sont correctement orientées, mais elles peuvent encore être dans les mauvaises positions. C’est maintenant que commence la PLL, qui signifie « Permutation of the Last Layer », ou « permutation de la dernière couche ».\r
\r
La différence entre OLL et PLL est fondamentale. L’OLL s’occupe de **l’orientation**, tandis que la PLL s’occupe de **la position**.\r
\r
Après une OLL correctement effectuée, la face supérieure possède la bonne couleur partout. Pourtant, lorsqu’on regarde les côtés du cube, les couleurs peuvent être décalées. Certaines pièces doivent donc encore être permutées, c’est-à-dire déplacées vers leur position correcte sans changer leur orientation.\r
\r
En Full PLL, il existe **21 cas différents**. Chaque cas correspond à une manière particulière dont les pièces de la dernière couche peuvent être permutées. Le solveur reconnaît la configuration et applique l’algorithme correspondant.\r
\r
Parmi les noms que l’on rencontre fréquemment, on trouve notamment les **T-perm**, **U-perm**, **J-perm**, **A-perm**, **Y-perm**, **V-perm** et plusieurs autres. Ces noms ne désignent pas des mouvements individuels. Ils désignent des **cas de permutation**.\r
\r
Par exemple, une T-perm est un algorithme complet permettant d’effectuer une permutation particulière des dernières pièces. Une séquence telle que « R U R’ U’ R’ F R2 U’ R’ U’ R U R’ F’ » n’est pas simplement « un mouvement T ». C’est une succession de rotations qui produit au final le résultat caractéristique du cas appelé T-perm.\r
\r
On peut faire une comparaison avec les échecs ou la musique. Le nom « T-perm » fonctionne davantage comme le nom d'une combinaison ou d'une séquence que comme le nom d'un coup unique. Les lettres R, U, F, etc. constituent les mouvements qui composent la séquence, tandis que « T-perm » désigne le résultat et le cas auquel cette séquence correspond.\r
\r
Comme pour l’OLL, il existe une version simplifiée appelée **2-look PLL**. Au lieu d'apprendre immédiatement les 21 algorithmes de PLL, on divise la dernière étape en deux sous-étapes. On commence par positionner correctement certains coins, puis on permute les arêtes restantes. Cette approche nécessite seulement quelques algorithmes supplémentaires et permet déjà de résoudre efficacement la dernière couche.\r
\r
Lorsque l’on maîtrise le 2-look OLL et le 2-look PLL, on possède déjà une version très fonctionnelle de CFOP. Il est ensuite possible d’apprendre progressivement les cas complets afin de réduire le nombre d’étapes nécessaires.\r
\r
## Pourquoi CFOP est-il plus rapide que la méthode débutant ?\r
\r
Le principal avantage de CFOP ne vient pas simplement du fait qu’elle possède davantage d’algorithmes. Son avantage vient surtout de la manière dont elle regroupe les opérations.\r
\r
Dans la méthode débutant, la première couche est construite séparément, puis la deuxième couche est construite séparément. Le solveur traite donc les coins et les arêtes individuellement. En CFOP, les quatre paires F2L permettent de résoudre simultanément un coin et une arête. Cela réduit considérablement le nombre de mouvements et surtout le nombre de décisions intermédiaires.\r
\r
La dernière couche est également fortement optimisée. Avec la méthode débutant, on peut résoudre successivement la croix, l’orientation des coins, la permutation des coins et la permutation des arêtes. Avec CFOP complet, l’OLL peut orienter toute la dernière couche en un seul algorithme et la PLL peut ensuite permuter toute la dernière couche avec un second algorithme.\r
\r
Un solveur CFOP expérimenté peut ainsi effectuer une résolution complète avec relativement peu de mouvements. Une résolution CFOP efficace tourne souvent autour d’une cinquantaine de mouvements, même si le nombre exact dépend du scramble, de l’optimisation de la Cross, des solutions F2L choisies et du niveau du solveur. La méthode débutant demande généralement davantage de mouvements, car les différentes pièces sont traitées séparément.\r
\r
## L’importance du lookahead\r
\r
À haut niveau, connaître les algorithmes n’est qu’une partie du problème. Le lookahead devient extrêmement important, particulièrement pendant le F2L.\r
\r
Le principe est de ne pas attendre d’avoir terminé une action pour commencer à réfléchir à la suivante. Pendant l’insertion d’une paire, les yeux cherchent déjà la prochaine paire. Pendant que les doigts terminent l’algorithme actuel, le cerveau prépare le suivant.\r
\r
Cela permet d’éviter le phénomène classique du « stop and go ». Un débutant peut tourner rapidement pendant quelques mouvements, puis s’arrêter complètement pendant une ou deux secondes pour chercher la prochaine pièce. Ces pauses peuvent coûter davantage de temps que les mouvements eux-mêmes.\r
\r
C’est pourquoi un solveur qui tourne légèrement moins vite mais sans interruption peut être beaucoup plus rapide qu’un solveur qui effectue ses mouvements à très haute vitesse tout en faisant de longues pauses pour réfléchir.\r
\r
Le lookahead est donc l’une des compétences les plus importantes à développer avant de chercher à apprendre énormément de nouveaux algorithmes. Il est généralement plus rentable d’avoir un F2L fluide et bien anticipé que de connaître quelques dizaines de cas OLL supplémentaires mais de perdre plusieurs secondes entre chaque paire.\r
\r
## Les rotations du cube\r
\r
CFOP utilise également des rotations du cube, notamment les rotations notées **x**, **y** et **z**. Elles sont différentes des mouvements R, U, F, etc., car elles ne font pas tourner une seule face : elles font tourner le cube entier.\r
\r
Une rotation y, par exemple, fait tourner l’ensemble du cube autour de son axe vertical. Ces rotations permettent au solveur de changer son point de vue ou de placer une situation particulière dans une position plus facile à résoudre.\r
\r
Les rotations peuvent être très utiles, mais leur utilisation excessive peut ralentir la résolution. Un speedcuber cherche donc généralement à trouver un équilibre entre visibilité, ergonomie et nombre de rotations. Certaines situations F2L peuvent être résolues plus efficacement avec une rotation, tandis que d’autres peuvent être traitées directement depuis la position actuelle.\r
\r
## Apprendre CFOP progressivement\r
\r
Il n’est pas nécessaire d’apprendre CFOP complet d’un seul coup. Une progression beaucoup plus logique consiste d’abord à apprendre la Cross correctement, puis à remplacer progressivement la méthode débutant par du F2L intuitif.\r
\r
Une fois le F2L maîtrisé, on peut utiliser le 2-look OLL et le 2-look PLL. À ce stade, on possède déjà une méthode CFOP complète permettant d’obtenir de très bons temps sans avoir mémorisé les 78 algorithmes du Full OLL et du Full PLL.\r
\r
On peut ensuite apprendre progressivement les 21 PLL. Cette étape apporte généralement un gain très intéressant, car chaque cas PLL permet de terminer la dernière couche en une seule séquence. Après cela, on peut commencer à apprendre les 57 OLL.\r
\r
Il est cependant déconseillé de considérer les 57 OLL comme une priorité absolue lorsque l’on débute. Apprendre le 57e algorithme OLL ne sert pas à grand-chose si le F2L comporte encore de longues pauses ou des mouvements inutiles. Le gain potentiel du lookahead, de l’efficacité F2L et de la fluidité est souvent beaucoup plus important.\r
\r
## CFOP complet\r
\r
Le CFOP complet peut donc être résumé ainsi : la **Cross** construit une croix efficace, généralement sur la face du dessous. Le **F2L** associe les coins et les arêtes correspondants afin de résoudre les deux premières couches en quatre paires. L’**OLL** oriente l’ensemble de la dernière couche afin que toutes ses pièces présentent la bonne couleur vers le haut. Enfin, la **PLL** permute ces pièces afin de les placer définitivement.\r
\r
La puissance de CFOP vient de cette séparation très claire entre construction, orientation et permutation. La méthode transforme une résolution qui peut sembler chaotique en quatre problèmes relativement précis. À mesure que le niveau augmente, le solveur cherche à optimiser chacun de ces problèmes : une Cross plus courte, un F2L plus intuitif et fluide, des algorithmes OLL et PLL rapides, moins de rotations et surtout un meilleur lookahead.\r
\r
CFOP demande donc davantage de mémoire que la méthode débutant, surtout en version complète. Le Full OLL représente 57 algorithmes et le Full PLL 21, soit 78 algorithmes pour ces deux dernières étapes. Cependant, il ne faut pas voir ces 78 algorithmes comme un prérequis pour commencer. Le 2-look OLL et le 2-look PLL permettent de pratiquer CFOP avec beaucoup moins de formules.\r
\r
Par rapport à d’autres méthodes avancées comme Roux ou Petrus, CFOP mise fortement sur les algorithmes et sur la résolution par paires. Roux utilise davantage une construction par blocs et peut nécessiter moins de rotations du cube, tandis que Petrus repose sur une logique différente de construction et d’orientation. CFOP reste néanmoins extrêmement populaire parce que sa structure est claire, ses techniques sont très étudiées et son potentiel de vitesse est exceptionnel.\r
\r
En résumé, la méthode CFOP n’est pas simplement une méthode débutant avec davantage de formules. C’est une autre manière de penser la résolution. Le débutant cherche principalement à savoir « quelle formule dois-je faire maintenant ? ». Le solveur CFOP expérimenté cherche plutôt à comprendre « quelles pièces vais-je résoudre ensuite, comment puis-je les associer efficacement et comment puis-je anticiper la suite pendant que je termine ce que je fais actuellement ? ».\r
\r
C’est précisément cette évolution — passer de l’exécution mécanique d’algorithmes à la reconnaissance et à l’anticipation — qui permet de passer progressivement d’une résolution simplement correcte à une résolution réellement rapide.\r
`,r=`# Méthode des blocs — Roux : Blocs + CMLL + LSE\r
\r
La méthode **Roux** est une méthode avancée de résolution du Rubik’s Cube 3×3 qui fonctionne très différemment de la méthode débutant et de CFOP. Alors que CFOP construit une croix puis résout les deux premières couches avec quatre paires F2L, Roux ne cherche pas à construire une croix. La méthode repose principalement sur la construction de deux grands blocs, suivie de la résolution des coins de la dernière couche avec CMLL, puis de la résolution finale des arêtes avec LSE.\r
\r
Le nom « Roux » vient de son créateur, Gilles Roux. La philosophie générale de la méthode est de résoudre progressivement de gros ensembles de pièces tout en laissant volontairement certaines parties du cube libres afin de pouvoir les manipuler efficacement dans les étapes suivantes. Cette organisation donne à Roux une sensation très différente de CFOP : au lieu d'avoir l'impression de construire le cube couche par couche, on a davantage l'impression de construire deux « murs » ou deux blocs autour du cube, puis de terminer ce qui reste au milieu.\r
\r
La méthode complète peut être résumée en quatre grandes phases : **premier bloc, second bloc, CMLL et LSE**. Les deux premières étapes construisent les structures principales du cube. CMLL signifie « Corners of the Last Layer », c'est-à-dire les coins de la dernière couche. Cette étape permet de résoudre simultanément les quatre coins de la dernière couche. Enfin, LSE signifie « Last Six Edges » : les six dernières arêtes sont alors résolues, en même temps que les centres supérieur et inférieur.\r
\r
## Le principe fondamental de Roux\r
\r
Pour comprendre Roux, il faut oublier une partie de la logique de CFOP. En CFOP, la Cross constitue une fondation complète sur une face et les quatre paires F2L remplissent ensuite les emplacements autour de cette croix. Roux ne cherche pas à obtenir une fondation circulaire complète. Il construit plutôt un bloc rectangulaire de pièces sur un côté du cube.\r
\r
Le premier objectif est généralement de construire un bloc **1×2×3** sur le côté gauche du cube. Ce bloc est constitué de plusieurs pièces correctement assemblées autour du centre gauche. Il comprend essentiellement deux coins et les arêtes qui les relient, ainsi que les éléments nécessaires pour former une structure de trois pièces de profondeur.\r
\r
Il est important de ne pas appeler ce bloc une « croix ». Une croix est une structure spécifique composée d'un centre et de quatre arêtes autour de lui. Le bloc Roux est complètement différent : il s'agit d'un volume de pièces assemblées en trois dimensions. Le but n'est donc pas de construire une forme symétrique autour d'un centre, mais de créer une structure solide de **1×2×3**.\r
\r
Le choix du côté gauche est principalement conventionnel. La méthode peut être adaptée à différentes orientations, mais de nombreux tutoriels utilisent le côté gauche comme référence. Cela permet ensuite de réserver certaines tranches et certains mouvements pour les étapes suivantes.\r
\r
## Premier bloc\r
\r
La première grande étape consiste donc à construire le premier bloc 1×2×3, généralement sur la gauche. On commence par placer correctement les pièces qui formeront le bloc, puis on les assemble progressivement.\r
\r
Cette étape est largement intuitive. Contrairement à une méthode qui demande immédiatement de mémoriser une longue liste d'algorithmes, le solveur Roux doit surtout apprendre à comprendre les relations entre les pièces. Il cherche les coins et les arêtes nécessaires, les rapproche et les insère dans le bloc sans détruire les éléments déjà construits.\r
\r
La difficulté vient du fait qu'il faut penser en trois dimensions. Dans CFOP, le solveur apprend rapidement à reconnaître des paires coin-arête. Dans Roux, il doit apprendre à voir des groupes de plusieurs pièces qui peuvent être assemblés en une structure cohérente.\r
\r
Une fois le premier bloc terminé, une partie importante du cube est résolue, mais la méthode laisse volontairement une grande quantité d'espace libre. Cette liberté est essentielle pour construire le second bloc.\r
\r
## Second bloc\r
\r
Après le premier bloc vient le second bloc. Il est généralement construit sur le côté opposé au premier. Si le premier bloc a été construit à gauche, le second sera donc construit à droite.\r
\r
L'objectif est de créer un deuxième bloc 1×2×3 sans détruire le premier. Les deux blocs forment alors une sorte de structure composée de deux « murs » séparés par une zone centrale encore non résolue.\r
\r
Cette étape demande une bonne compréhension des mouvements, car le solveur doit manipuler les pièces disponibles sans casser le bloc déjà construit. Il doit également éviter de remplir inutilement la zone centrale, puisque cette zone sera précisément utilisée plus tard lors de la dernière étape.\r
\r
Lorsque les deux blocs sont terminés, une grande partie du cube est déjà résolue. Les quatre coins correspondant aux blocs sont en place, les structures latérales sont construites et il reste principalement les quatre coins de la dernière couche ainsi que les arêtes et les centres qui seront traités pendant les dernières étapes.\r
\r
C'est une différence fondamentale avec CFOP. En CFOP, après le F2L, les deux premières couches sont complètement remplies. En Roux, une partie centrale reste volontairement vide. Cette zone n'est pas un oubli : elle constitue un espace de travail essentiel pour la suite.\r
\r
## CMLL — Corners of the Last Layer\r
\r
Une fois les deux blocs terminés, on passe au CMLL, qui signifie **Corners of the Last Layer**. Cette étape consiste à résoudre les quatre coins de la dernière couche.\r
\r
Le grand avantage du CMLL est qu'il permet de traiter les quatre coins simultanément. Il ne s'agit donc pas seulement de les orienter comme dans une méthode débutant : l'objectif est de les orienter et de les permuter afin que les quatre coins soient complètement résolus.\r
\r
Autrement dit, après un CMLL réussi, les quatre coins de la dernière couche sont dans leurs bonnes positions et dans leurs bonnes orientations.\r
\r
Cela signifie que CMLL combine deux opérations qui sont séparées dans certaines autres méthodes. Dans la méthode débutant, on peut d'abord orienter les coins jaunes, puis les positionner. En Roux, un algorithme CMLL peut réaliser l'ensemble du travail en une seule séquence.\r
\r
Il existe environ **42 cas CMLL** lorsqu'on utilise le système complet. Chaque cas correspond à une configuration particulière des quatre coins. Le solveur reconnaît le motif présent sur le cube et applique l'algorithme correspondant.\r
\r
Cependant, comme pour OLL et PLL dans CFOP, il n'est pas nécessaire d'apprendre immédiatement les 42 algorithmes. Il est possible d'utiliser une approche appelée **2-look CMLL**, qui sépare le travail en plusieurs étapes et demande moins de mémoire.\r
\r
Le CMLL constitue donc la principale partie algorithmique de Roux. Néanmoins, même avec le CMLL complet, Roux demande généralement moins de formules que le CFOP complet, qui nécessite 57 OLL et 21 PLL, soit 78 algorithmes rien que pour les deux dernières étapes.\r
\r
## Une particularité importante de Roux : les blocs restent utiles\r
\r
Un aspect intéressant de Roux est que les blocs construits au début restent généralement très importants pendant la résolution. Le solveur doit constamment faire attention à ne pas les détruire inutilement.\r
\r
Cela développe une autre manière de regarder le cube. En CFOP, le solveur pense souvent en termes de Cross, de paires F2L et de dernière couche. En Roux, il pense davantage en termes de blocs, de pièces restantes et de mouvements permettant de préserver les structures déjà construites.\r
\r
Cette façon de réfléchir peut demander un certain temps d'adaptation pour quelqu'un qui vient de CFOP. Le cube peut sembler moins « organisé » visuellement, alors qu'en réalité sa structure est volontairement organisée autour des deux blocs.\r
\r
## LSE — Last Six Edges\r
\r
Après le CMLL, les quatre coins de la dernière couche sont résolus. Il reste alors une configuration particulière dans laquelle les principales pièces encore non résolues sont les **six dernières arêtes**, ainsi que les centres supérieur et inférieur.\r
\r
Cette dernière grande étape s'appelle **LSE**, pour « Last Six Edges ».\r
\r
LSE est probablement l'étape qui donne à Roux sa sensation la plus particulière. Alors que CFOP repose énormément sur des algorithmes utilisant différentes faces du cube, LSE repose fortement sur les mouvements de la tranche centrale et sur les mouvements de la face U.\r
\r
Le mouvement le plus caractéristique est donc **M**, qui signifie « Middle ». Contrairement à R, L, U, D, F et B, M ne représente pas une face extérieure du cube. Il représente la **tranche centrale située entre la face gauche et la face droite**.\r
\r
Cette tranche est parallèle à la face L. Autrement dit, imagine que tu regardes le cube de face : M correspond à la colonne centrale qui traverse le cube. Elle peut être tournée indépendamment des faces extérieures.\r
\r
La notation M possède également une convention de direction particulière. M est généralement défini comme tournant dans le même sens que L lorsque l'on regarde directement la face gauche. Cette convention peut sembler peu intuitive au début, mais elle devient rapidement naturelle avec la pratique.\r
\r
Il faut donc éviter de considérer M comme une « septième face ». R, L, U, D, F et B représentent les six faces extérieures du cube. M représente une tranche interne.\r
\r
## Pourquoi M est-il si important dans Roux ?\r
\r
La grande force de M dans Roux vient du fait que les deux blocs construits au début laissent précisément une zone centrale disponible. Le solveur peut donc utiliser la tranche M comme une sorte de zone de travail pour déplacer les arêtes restantes sans détruire les deux blocs.\r
\r
C'est l'une des raisons pour lesquelles Roux peut effectuer la fin de la résolution avec relativement peu de mouvements. Au lieu de déplacer les arêtes en utilisant constamment les faces extérieures, le solveur exploite directement la tranche centrale.\r
\r
Les mouvements U et M deviennent ainsi extrêmement importants dans la dernière partie de la résolution. Une fois le fonctionnement de cette mécanique compris, LSE peut devenir une étape très fluide et rapide.\r
\r
Il faut toutefois préciser qu'une démonstration 3D simplifiée ne représente pas toujours correctement cette étape. Si un moteur de cube ne permet que les rotations des six faces extérieures, il ne peut pas reproduire directement le mouvement M. Une démonstration peut alors utiliser des mouvements U, R ou L comme représentation simplifiée de certaines opérations. Cela peut illustrer la logique générale, mais ce n'est pas une reproduction exacte de la technique LSE utilisée en Roux.\r
\r
## Les différentes phases de LSE\r
\r
LSE peut elle-même être considérée comme une succession de sous-problèmes. Le solveur commence généralement par organiser les arêtes de manière à réduire progressivement le nombre de pièces à traiter.\r
\r
Une partie importante du travail consiste à orienter correctement les arêtes. Une fois cette orientation obtenue, les arêtes peuvent être regroupées et permutées efficacement grâce aux mouvements U et M.\r
\r
La fin de Roux demande donc une bonne compréhension des cycles d'arêtes. Au lieu de chercher une formule unique correspondant à chaque configuration, le solveur apprend progressivement comment ses mouvements affectent les six arêtes restantes.\r
\r
Cette approche donne à LSE une sensation beaucoup plus « mécanique » et intuitive que certaines parties de CFOP. Avec suffisamment d'entraînement, le solveur peut apprendre à reconnaître rapidement les groupes d'arêtes et à effectuer les séquences nécessaires presque automatiquement.\r
\r
## Roux et les rotations du cube\r
\r
Une caractéristique souvent appréciée de Roux est la possibilité de réaliser de nombreuses opérations sans effectuer autant de rotations complètes du cube qu'en CFOP.\r
\r
Les rotations peuvent être coûteuses parce qu'elles changent complètement le point de vue du solveur. Roux cherche davantage à conserver une orientation stable tout en exploitant les blocs et la tranche M.\r
\r
Cela ne signifie pas que Roux n'utilise jamais de rotations. Elles existent et peuvent être utiles. Cependant, la philosophie générale de la méthode permet souvent de limiter leur utilisation.\r
\r
Cette caractéristique est particulièrement intéressante pour le speedcubing, car elle permet au solveur de conserver une prise en main relativement stable du cube.\r
\r
## Les sensations de Roux\r
\r
Roux donne généralement une sensation très différente de CFOP. CFOP est fortement associé aux mouvements rapides des doigts, aux algorithmes F2L, OLL et PLL et aux enchaînements de mouvements sur les faces extérieures.\r
\r
Roux possède une identité beaucoup plus marquée autour de la construction de blocs et des mouvements de la tranche M. Les pouces jouent également un rôle important dans certaines techniques de manipulation, notamment parce que M doit être effectué rapidement et de manière confortable.\r
\r
Le solveur Roux apprend donc progressivement une gestuelle différente. Les mouvements de tranche deviennent naturels et peuvent être intégrés dans des séquences très rapides.\r
\r
## Roux contre CFOP\r
\r
La comparaison entre Roux et CFOP ne peut pas simplement se résumer à « l'une est meilleure que l'autre ». Les deux méthodes ont des philosophies différentes.\r
\r
CFOP est extrêmement structurée : Cross, F2L, OLL puis PLL. Elle possède un très grand écosystème d'algorithmes et de ressources d'apprentissage. Son système F2L est particulièrement puissant et permet d'obtenir d'excellentes performances.\r
\r
Roux repose davantage sur la construction intuitive de blocs, le CMLL et la résolution efficace des dernières arêtes avec LSE. La méthode peut nécessiter moins d'algorithmes en version complète et permet de limiter les rotations du cube, mais elle demande une autre manière de visualiser les pièces.\r
\r
En termes de nombre de mouvements, une résolution Roux efficace se situe souvent autour de **45 à 50 mouvements**, même si le nombre réel varie selon le scramble, la solution choisie et le niveau du solveur. Le nombre de mouvements n'est cependant pas tout : l'ergonomie, la fluidité, le lookahead et la facilité d'exécution des mouvements jouent également un rôle majeur dans la vitesse finale.\r
\r
## Roux et la mémoire\r
\r
Un des avantages souvent cités de Roux est que le nombre d'algorithmes à apprendre peut être inférieur à celui du CFOP complet. Le CMLL complet représente environ 42 algorithmes, auxquels s'ajoutent les techniques et algorithmes nécessaires pour LSE.\r
\r
Cependant, il serait faux de dire que Roux est simplement « CFOP avec moins de formules ». La difficulté est déplacée ailleurs. Roux demande notamment une bonne capacité à construire intuitivement les blocs, à visualiser les pièces restantes et à comprendre les cycles d'arêtes.\r
\r
La charge mentale ne disparaît donc pas : elle change de forme. CFOP demande beaucoup de reconnaissance de cas et de mémorisation d'algorithmes, tandis que Roux demande davantage de compréhension spatiale et de contrôle des blocs.\r
\r
## Roux résumé simplement\r
\r
La logique de Roux peut finalement être résumée comme une construction en quatre temps.\r
\r
On commence par construire un **premier bloc 1×2×3**, généralement sur la gauche. On construit ensuite un **second bloc 1×2×3** sur le côté opposé, sans détruire le premier. On obtient alors deux structures latérales et une zone centrale volontairement laissée libre.\r
\r
On passe ensuite au **CMLL**, qui résout les quatre coins de la dernière couche en combinant leur orientation et leur permutation. En version complète, cette étape comporte environ 42 cas, mais une approche 2-look permet de réduire considérablement le nombre d'algorithmes à apprendre au début.\r
\r
Enfin, on termine avec le **LSE**, qui signifie « Last Six Edges ». Les six dernières arêtes ainsi que les centres U et D sont résolus, principalement grâce aux mouvements U et M. C'est cette dernière phase qui donne à Roux une grande partie de son identité et explique pourquoi la compréhension de la tranche centrale est essentielle pour maîtriser la méthode.\r
\r
La grande idée derrière Roux est donc de ne pas remplir le cube couche par couche, mais de construire deux structures solides qui permettent ensuite de résoudre efficacement le reste. Là où CFOP demande au solveur de penser en termes de croix, de paires et d'algorithmes de dernière couche, Roux l'amène à penser en termes de **blocs, de pièces restantes, de mouvements de tranche et de cycles**.\r
\r
Roux est ainsi une méthode particulièrement intéressante pour quelqu'un qui souhaite aller au-delà de la simple résolution du Rubik's Cube et comprendre différentes philosophies de speedcubing. Elle montre qu'il n'existe pas une seule manière « correcte » de résoudre un cube : on peut construire des couches, des blocs ou utiliser d'autres structures, puis exploiter les propriétés mathématiques et mécaniques du puzzle pour parvenir au même résultat.\r
\r
En résumé, **CFOP optimise la résolution par paires et algorithmes, tandis que Roux optimise la construction de blocs et l'utilisation de la tranche centrale**. Le premier bloc et le second bloc constituent la structure, CMLL termine les coins et LSE exploite la liberté laissée au centre pour terminer les dernières arêtes. C'est cette combinaison qui fait de Roux l'une des grandes méthodes modernes du speedcubing.\r
`,t=`# Méthode ZZ — EOLine + blocs <R, U, L>\r
\r
La méthode **ZZ** est une méthode avancée de résolution du Rubik’s Cube 3×3 qui se distingue principalement par une idée fondamentale : **orienter correctement les arêtes dès le début de la résolution afin de simplifier énormément les étapes suivantes**. Là où CFOP commence par construire une Cross et Roux par construire des blocs, ZZ commence par une étape appelée **EO**, pour « Edge Orientation », c’est-à-dire l’orientation des arêtes.\r
\r
Cette caractéristique donne à ZZ une philosophie très particulière. Le solveur accepte de faire un travail plus complexe au début de la résolution afin de rendre le reste du cube beaucoup plus simple. Une fois l’orientation des arêtes terminée, certaines faces deviennent pratiquement interdites, car les utiliser pourrait détruire le travail effectué. En contrepartie, le solveur peut ensuite résoudre les deux premières couches avec un ensemble de mouvements beaucoup plus limité et très ergonomique.\r
\r
La méthode ZZ est donc souvent résumée par la séquence **EO → EOLine → blocs → dernière couche**. La première partie consiste à orienter les arêtes. La deuxième ajoute le placement de deux arêtes spécifiques afin de former l’EOLine. Ensuite, les deux premières couches sont résolues avec une liberté de mouvements réduite, principalement autour de **R, U et L**. Enfin, la dernière couche peut être résolue avec des techniques classiques comme OLL et PLL, ou avec des méthodes beaucoup plus avancées comme ZBLL.\r
\r
## L’idée fondamentale : Edge Orientation\r
\r
Pour comprendre ZZ, il faut d’abord comprendre ce qu’est l’orientation d’une arête. Une arête du Rubik’s Cube possède deux couleurs, mais selon sa position et son orientation, elle peut être considérée comme correctement ou incorrectement orientée selon les conventions utilisées par ZZ.\r
\r
L’objectif de l’EO est de faire en sorte que **toutes les arêtes du cube soient orientées de manière compatible avec la suite de la résolution**. Cela ne signifie pas que les arêtes sont déjà à leur bonne place. Elles peuvent être complètement mélangées. Ce qui compte à ce moment-là est uniquement leur orientation.\r
\r
Cette distinction entre orientation et position est fondamentale. Une pièce peut être au mauvais endroit mais correctement orientée. À l’inverse, elle peut se trouver au bon endroit mais être retournée. ZZ commence volontairement par régler le premier problème : l’orientation des arêtes.\r
\r
Une manière intuitive de comprendre cette orientation est de regarder les arêtes qui se trouvent sur les faces avant et arrière. Dans les conventions classiques de ZZ, certaines arêtes peuvent être considérées comme mal orientées lorsqu'elles nécessiteraient l'utilisation d'un mouvement F ou B pour être correctement manipulées dans la structure prévue par la méthode.\r
\r
L’objectif est donc de transformer le cube afin que toutes les arêtes puissent ensuite être manipulées sans avoir besoin d’utiliser directement les faces F et B. Cette contrainte est au cœur de la méthode.\r
\r
## Pourquoi éviter F et B après l'EO ?\r
\r
Après avoir terminé l’EO, les arêtes sont orientées de manière particulière. À partir de ce moment-là, les mouvements F et B deviennent problématiques, car ils peuvent modifier l’orientation des arêtes et détruire le travail réalisé pendant l’EO.\r
\r
C’est pourquoi ZZ impose une restriction très intéressante : **une fois l’EO terminée, on évite les mouvements F et B**.\r
\r
Le solveur travaille alors principalement avec les mouvements des faces **R, U et L**, auxquels peuvent évidemment s'ajouter leurs variantes comme R’, U’, L’, R2, U2 et L2.\r
\r
C’est de là que vient l’expression **<R, U, L>**. Elle signifie que la résolution de cette partie du cube est construite principalement avec les mouvements appartenant à cet ensemble.\r
\r
Cette restriction peut sembler être un handicap. Après tout, pourquoi volontairement s’interdire deux faces entières du cube ? La réponse est que le travail supplémentaire effectué au début permet précisément de rendre cette restriction possible. En échange de l’EO, le solveur obtient une résolution beaucoup plus contrôlée et souvent très ergonomique.\r
\r
C’est l’une des idées les plus élégantes de ZZ : **on rend le début plus difficile pour rendre la suite plus facile**.\r
\r
## EOLine\r
\r
L’étape suivante est appelée **EOLine**. Le nom combine « EO » et « Line ».\r
\r
L’EO signifie que les arêtes sont correctement orientées. La « Line » ajoute le placement de deux arêtes particulières : les arêtes **DF** et **DB**, c’est-à-dire les arêtes situées à l’avant et à l’arrière de la face du dessous.\r
\r
L’objectif est donc d'obtenir simultanément une orientation correcte de toutes les arêtes et une ligne formée par les deux arêtes centrales correspondantes.\r
\r
Cette ligne sert de fondation pour la suite de la résolution. Une fois l’EOLine terminée, les arêtes sont orientées correctement et les deux arêtes de référence sont placées. Le solveur peut alors passer à la construction des deux premières couches avec beaucoup moins de contraintes.\r
\r
EOLine est souvent considérée comme la partie la plus difficile à apprendre de ZZ. Avec CFOP, la Cross est relativement facile à reconnaître et à planifier. Avec ZZ, le solveur doit non seulement trouver deux arêtes spécifiques, mais également tenir compte de l’orientation de l’ensemble des arêtes.\r
\r
Il doit donc simultanément réfléchir à plusieurs informations : où se trouvent les arêtes, dans quelle orientation elles se trouvent, quels mouvements vont les déplacer, et comment construire progressivement la ligne sans détruire l’orientation déjà obtenue.\r
\r
Cela explique pourquoi la première étape de ZZ peut sembler beaucoup plus difficile que la Cross de CFOP.\r
\r
## EOLine pendant l'inspection\r
\r
Comme pour la Cross en CFOP, un solveur ZZ expérimenté cherche à préparer son EOLine pendant le temps d’inspection.\r
\r
Le but est d’observer le cube avant de commencer officiellement la résolution et de déterminer une séquence de mouvements permettant de réaliser l’EO et la Line de manière efficace.\r
\r
La difficulté supplémentaire vient du fait que l’EO concerne potentiellement toutes les arêtes du cube. Le solveur ne peut donc pas simplement regarder quatre pièces autour d’un centre comme dans une Cross classique. Il doit analyser beaucoup plus d’informations visuelles.\r
\r
Avec l’expérience, cette reconnaissance devient progressivement plus rapide. Le solveur apprend à repérer les arêtes mal orientées presque immédiatement et à construire mentalement une séquence qui permet de les corriger tout en positionnant DF et DB.\r
\r
Une EOLine bien planifiée peut donc être réalisée très efficacement, mais elle demande généralement beaucoup plus de pratique de reconnaissance que la Cross classique.\r
\r
## Les blocs après EOLine\r
\r
Une fois l’EOLine terminée, ZZ change complètement de sensation.\r
\r
Le solveur peut alors résoudre les deux premières couches avec un ensemble de mouvements beaucoup plus limité. Les faces F et B sont généralement évitées, tandis que R, U et L deviennent les principaux outils de construction.\r
\r
Cette contrainte donne une structure très particulière à la résolution. Le solveur peut construire les pièces des deux premières couches avec une grande régularité, sans avoir constamment besoin de tourner le cube pour accéder à une nouvelle face.\r
\r
La construction ressemble à certains aspects du F2L de CFOP, mais elle est différente dans sa logique. On peut toujours associer des coins et des arêtes, mais l’absence de F et B modifie complètement les possibilités de manipulation.\r
\r
L’un des grands avantages de cette restriction est la réduction des rotations du cube. Le solveur peut souvent conserver la même orientation générale pendant une grande partie de la résolution.\r
\r
## Un F2L sans rotations\r
\r
Après l’EOLine, les deux blocs restants peuvent être comparés à une forme de F2L, mais avec une différence essentielle : le solveur travaille dans un espace de mouvements beaucoup plus restreint.\r
\r
Dans CFOP, il est courant de tourner le cube pour mettre une paire F2L dans une position plus confortable. Dans ZZ, l’objectif est justement de pouvoir résoudre les paires sans avoir constamment besoin de changer l’orientation du cube.\r
\r
Cela peut donner une sensation particulièrement fluide. Les doigts travaillent principalement autour de R, U et L, et les séquences peuvent être enchaînées avec relativement peu de mouvements parasites.\r
\r
Cette ergonomie constitue l’un des principaux arguments en faveur de ZZ. Une fois l’EOLine réalisée, le solveur peut avoir l’impression que le cube est devenu beaucoup plus « prévisible ».\r
\r
## Le coût de cette simplicité\r
\r
Cependant, il faut garder à l’esprit que cette facilité arrive après un investissement important au début.\r
\r
En CFOP, la Cross est généralement relativement simple à construire et le solveur dispose ensuite d’une grande liberté de mouvements pendant le F2L. En ZZ, cette liberté est volontairement sacrifiée après l’EO.\r
\r
On peut donc considérer qu’il existe un échange : **ZZ paie un coût cognitif important au début afin d’obtenir une résolution plus contrainte et plus ergonomique ensuite**.\r
\r
C’est pour cela que ZZ peut sembler difficile lors des premières séances. Le début est inhabituel, l’EO demande une nouvelle manière de regarder les arêtes et le solveur doit apprendre à raisonner avec une contrainte qu’il n’avait pas dans la méthode débutant ou CFOP.\r
\r
Mais une fois cette phase maîtrisée, la résolution peut devenir extrêmement fluide.\r
\r
## La dernière couche\r
\r
Une fois les deux premières couches terminées, ZZ arrive à sa dernière couche.\r
\r
À ce moment-là, plusieurs possibilités existent. Une approche relativement classique consiste à utiliser des techniques similaires à CFOP, notamment **OLL puis PLL**.\r
\r
On peut donc terminer l’orientation de la dernière couche avec OLL, puis utiliser PLL pour permuter les pièces restantes.\r
\r
Cette approche permet de combiner le début spécifique de ZZ avec des algorithmes déjà connus des utilisateurs de CFOP. Un solveur qui connaît déjà OLL et PLL peut ainsi réutiliser une grande partie de ses connaissances.\r
\r
Cependant, ZZ possède également une possibilité beaucoup plus avancée appelée **ZBLL**.\r
\r
## ZBLL\r
\r
ZBLL signifie **Zborowski-Bruchem Last Layer**. Il s’agit d’une technique permettant, dans certaines conditions, de résoudre la dernière couche en **un seul algorithme** après avoir correctement préparé son orientation.\r
\r
L'idée est particulièrement puissante : au lieu de faire OLL puis PLL séparément, le solveur reconnaît directement le cas complet de la dernière couche et applique un algorithme qui réalise simultanément l'orientation et la permutation.\r
\r
Le système complet de ZBLL représente environ **493 cas**, ce qui est considérablement plus lourd à mémoriser que les 57 OLL et 21 PLL du CFOP complet.\r
\r
Pour cette raison, ZBLL n'est absolument pas nécessaire pour apprendre ZZ. Il s'agit d'une spécialisation avancée destinée aux solveurs qui souhaitent pousser très loin l'optimisation de la méthode.\r
\r
Il est donc parfaitement possible de pratiquer ZZ avec une dernière couche classique. Le ZBLL doit être considéré comme une option avancée et non comme une condition pour dire que l'on « connaît ZZ ».\r
\r
## Le rôle de la contrainte <R, U, L>\r
\r
L’expression **<R, U, L>** est particulièrement importante pour comprendre ZZ.\r
\r
En mathématiques et en théorie des groupes, les symboles entre chevrons peuvent être utilisés pour désigner l'ensemble des mouvements générés par certains éléments. Dans le contexte du Rubik’s Cube, on peut simplement retenir ici que ZZ cherche à résoudre une grande partie du cube avec les mouvements R, U et L, ainsi que leurs variantes.\r
\r
Cette contrainte n'est pas seulement esthétique. Elle a des conséquences très concrètes sur la manière de construire les paires et sur la façon dont le cube se comporte.\r
\r
Le solveur apprend progressivement à exploiter cet ensemble limité de mouvements. Au lieu de chercher n'importe quel mouvement possible, il cherche des solutions compatibles avec la structure déjà construite.\r
\r
Cela réduit le nombre de possibilités immédiates et peut rendre les séquences plus régulières.\r
\r
## Une analogie avec les échecs\r
\r
On peut comparer cette philosophie à une contrainte stratégique aux échecs, mais il faut éviter de pousser l'analogie trop loin.\r
\r
ZZ ne consiste évidemment pas à « ouvrir par e4 » ou à suivre une ouverture précise. Il s'agit plutôt de décider dès le début de la partie que certaines possibilités seront volontairement exclues afin de simplifier la suite.\r
\r
Une analogie plus proche serait celle d'un joueur qui accepte volontairement une structure ou une restriction particulière parce qu'elle lui permet ensuite de jouer dans un environnement plus prévisible.\r
\r
Dans ZZ, l'EO joue ce rôle. Le solveur accepte de consacrer une partie importante du début de la résolution à l'orientation des arêtes. En échange, il peut ensuite éviter F et B et travailler principalement avec R, U et L.\r
\r
La comparaison avec les échecs doit donc être comprise comme une analogie de **contrainte stratégique**, et non comme une équivalence entre les mouvements des deux jeux.\r
\r
## ZZ contre CFOP\r
\r
La principale différence entre ZZ et CFOP se situe au début.\r
\r
CFOP commence par une Cross relativement intuitive et laisse ensuite une grande liberté de mouvement pour résoudre le F2L. ZZ commence par une EO beaucoup plus exigeante, puis ajoute la Line. En échange, la suite peut être réalisée avec beaucoup moins de rotations et un ensemble de mouvements plus restreint.\r
\r
Le F2L de CFOP peut donc être très flexible, tandis que la résolution après EOLine dans ZZ est plus contrainte mais également plus régulière.\r
\r
CFOP possède également un écosystème d'apprentissage extrêmement développé et une progression très claire : Cross, F2L, 2-look OLL/PLL, puis Full PLL et Full OLL. ZZ demande davantage de compréhension de l'orientation des arêtes dès le début.\r
\r
Pour un débutant complet, CFOP est généralement plus facile à commencer. Pour quelqu'un qui apprécie les méthodes plus techniques et les contraintes élégantes, ZZ peut devenir particulièrement intéressant une fois l'EO comprise.\r
\r
## ZZ contre Roux\r
\r
ZZ et Roux sont également très différents.\r
\r
Roux repose sur deux blocs latéraux, puis sur CMLL et LSE. ZZ repose sur l'orientation des arêtes, l'EOLine et une résolution contrainte des deux premières couches.\r
\r
Les deux méthodes peuvent produire des résolutions relativement courtes, souvent autour de **45 à 50 mouvements** pour une résolution efficace, mais elles atteignent cette efficacité par des chemins très différents.\r
\r
Roux utilise énormément la tranche M dans sa dernière étape, tandis que ZZ cherche au contraire à exploiter principalement les mouvements R, U et L pendant une grande partie de la résolution.\r
\r
Roux donne donc une sensation de construction de blocs et de travail dans la tranche centrale. ZZ donne davantage une sensation de contrôle des arêtes et de résolution dans un espace de mouvements restreint.\r
\r
## La principale difficulté de ZZ\r
\r
La grande difficulté de ZZ est donc concentrée au début.\r
\r
L'EO demande de développer une nouvelle façon de regarder le cube. Au lieu de simplement chercher les pièces nécessaires à une croix, il faut comprendre l'orientation de l'ensemble des arêtes.\r
\r
Ensuite, l'EOLine demande de combiner cette orientation avec le placement de deux arêtes spécifiques. Cette planification peut être mentalement exigeante, particulièrement pendant l'inspection.\r
\r
Mais une fois l'EOLine terminée, la méthode devient beaucoup plus régulière. Les mouvements disponibles sont limités, les rotations peuvent être réduites et les blocs restants peuvent être construits avec une grande fluidité.\r
\r
Cela explique pourquoi ZZ est souvent décrite comme une méthode dont la courbe d'apprentissage est inversée par rapport à ce que l'on pourrait attendre : **le début est plus difficile que celui de CFOP, mais la suite peut devenir plus confortable et plus ergonomique.**\r
\r
## ZZ résumé simplement\r
\r
La logique de ZZ peut finalement être résumée en quatre grandes idées.\r
\r
On commence par **EO**, qui consiste à orienter toutes les arêtes du cube. Cette étape constitue la particularité fondamentale de ZZ. Une fois les arêtes orientées, on évite généralement les mouvements F et B afin de ne pas détruire cette orientation.\r
\r
On réalise ensuite l’**EOLine**, qui ajoute le placement des deux arêtes DF et DB. On obtient ainsi une structure de départ qui permet de poursuivre la résolution avec une grande partie des arêtes déjà orientées et avec un espace de mouvements fortement contrôlé.\r
\r
On résout ensuite les deux premières couches en utilisant principalement **R, U et L**. Cette partie peut être comparée à un F2L fortement contraint, avec peu de rotations du cube et une gestuelle particulièrement régulière.\r
\r
Enfin, on termine la dernière couche avec des méthodes classiques comme **OLL + PLL**, ou avec des techniques avancées comme **ZBLL** pour les solveurs qui souhaitent aller beaucoup plus loin.\r
\r
La philosophie de ZZ est donc très différente de celle de CFOP et de Roux. **CFOP commence simplement puis devient progressivement algorithmique. Roux construit des blocs et exploite la tranche M. ZZ investit énormément dans l'orientation des arêtes dès le départ afin de rendre le reste de la résolution plus contraint et plus ergonomique.**\r
\r
C'est cette idée — **payer de la complexité au début pour obtenir de la simplicité ensuite** — qui constitue véritablement le cœur de ZZ.\r
`,s=`# Méthode Petrus — Blocs 2×2×2 → 2×2×3 → EO → fin\r
\r
La méthode **Petrus** est une méthode avancée de résolution du Rubik’s Cube 3×3 qui repose principalement sur la construction progressive de blocs. Elle porte le nom de son créateur, Lars Petrus, et se distingue des méthodes comme CFOP, Roux et ZZ par l’ordre dans lequel elle traite les différents problèmes du cube. Son principe général consiste à construire d’abord un petit bloc 2×2×2, à l’agrandir en bloc 2×2×3, puis à orienter les arêtes avant de terminer progressivement les deux premières couches et la dernière couche.\r
\r
La philosophie de Petrus est particulièrement intéressante parce qu’elle cherche à éviter de résoudre trop de pièces trop tôt. Le solveur construit d’abord une petite structure solide, puis l’agrandit progressivement tout en conservant une grande liberté de mouvement. Une fois un bloc suffisamment important construit, il utilise l’orientation des arêtes pour simplifier fortement la fin de la résolution.\r
\r
La méthode peut donc être résumée ainsi : **2×2×2 → 2×2×3 → EO → fin**. Les deux premières étapes construisent les blocs principaux. L’EO, pour « Edge Orientation », permet ensuite d’orienter les arêtes. Enfin, les dernières pièces sont résolues en utilisant une combinaison de techniques intuitives et d’algorithmes relativement simples.\r
\r
## La philosophie de Petrus\r
\r
Pour comprendre Petrus, il faut d'abord abandonner l'idée traditionnelle selon laquelle on doit commencer par construire une croix. Dans une méthode comme CFOP, la Cross constitue la première structure importante. Dans Roux, on commence par un bloc 1×2×3. Dans Petrus, on commence par quelque chose d'encore plus petit : un bloc **2×2×2**.\r
\r
Cette petite taille est volontaire. Le solveur ne cherche pas immédiatement à résoudre une grande partie du cube. Il cherche d'abord à construire une structure minimale mais suffisamment solide pour servir de fondation aux étapes suivantes.\r
\r
Un bloc 2×2×2 est un petit cube composé de huit pièces situées dans un même coin du Rubik's Cube. Il comprend généralement un coin central de la structure ainsi que les trois arêtes qui lui sont associées et les coins nécessaires pour compléter le volume 2×2×2.\r
\r
L'idée importante est que ces pièces sont toutes correctement positionnées les unes par rapport aux autres. Le solveur a donc créé un premier « morceau » résolu du cube sans avoir eu besoin de construire une face entière.\r
\r
## Construire le bloc 2×2×2\r
\r
La première étape consiste à rechercher les pièces qui peuvent former le bloc 2×2×2. Contrairement à une Cross, il n'existe pas une séquence fixe de mouvements que l'on applique systématiquement. Le solveur doit observer le cube, repérer les pièces compatibles et déterminer comment les rapprocher.\r
\r
Cette étape est donc très largement intuitive. Le but n'est pas de mémoriser une formule pour chaque configuration possible, mais de comprendre comment les pièces peuvent être déplacées et assemblées.\r
\r
On peut imaginer que l'on construit un petit cube dans l'un des huit coins géométriques du Rubik's Cube. Une fois les pièces correctement assemblées, elles forment une structure compacte qui peut être manipulée comme un bloc.\r
\r
Cette manière de résoudre le cube développe fortement la capacité à visualiser les relations entre les pièces. Le solveur ne cherche pas simplement « la pièce blanche » ou « l'arête rouge-verte ». Il cherche des groupes de pièces qui doivent être assemblés ensemble.\r
\r
C'est l'une des raisons pour lesquelles Petrus est considérée comme une méthode très formatrice. Elle pousse à comprendre la géométrie du puzzle plutôt qu'à appliquer automatiquement des algorithmes.\r
\r
## Du 2×2×2 au 2×2×3\r
\r
Une fois le bloc 2×2×2 terminé, l'objectif suivant est de l'agrandir en **2×2×3**.\r
\r
Cette étape consiste à ajouter une couche de profondeur au bloc déjà construit. Le petit cube initial devient donc une structure plus longue et plus importante.\r
\r
Le solveur doit rechercher les pièces nécessaires à cette extension et les intégrer sans détruire le bloc 2×2×2 déjà construit.\r
\r
Cette étape est intéressante parce qu'elle impose une première vraie contrainte de préservation. Le solveur doit manipuler le reste du cube tout en considérant le bloc déjà terminé comme une structure qu'il ne souhaite pas casser.\r
\r
Une fois le bloc 2×2×3 terminé, une partie importante du cube est résolue. Cependant, contrairement à CFOP, on ne possède toujours pas nécessairement une deuxième couche complète. Petrus ne cherche pas à remplir immédiatement toutes les positions disponibles. Il prépare plutôt une structure qui rend les étapes suivantes plus faciles.\r
\r
## Pourquoi construire un bloc plutôt qu'une croix ?\r
\r
La construction d'un bloc permet au solveur de contrôler plusieurs pièces simultanément. Une Cross classique fixe essentiellement quatre arêtes autour d'un centre. Un bloc 2×2×2, lui, constitue une véritable structure tridimensionnelle.\r
\r
Cette approche peut réduire certaines complications qui apparaissent lorsqu'on construit directement des couches complètes. Le solveur conserve également davantage de liberté pour manipuler les pièces qui n'ont pas encore été résolues.\r
\r
Petrus repose donc sur une philosophie de **résolution partielle volontaire**. On ne cherche pas à résoudre tout ce qui est immédiatement possible. On cherche à construire exactement ce dont on a besoin pour rendre les étapes suivantes plus simples.\r
\r
## L'étape EO — Edge Orientation\r
\r
Une fois le bloc 2×2×3 terminé, Petrus introduit une étape particulièrement importante : **EO**, ou « Edge Orientation ».\r
\r
Le principe est similaire à celui rencontré dans ZZ. Il s'agit d'orienter correctement les arêtes afin de rendre les mouvements futurs plus simples et plus prévisibles.\r
\r
La différence essentielle est le moment auquel cette orientation est effectuée.\r
\r
Dans ZZ, l'EO est pratiquement le point de départ de toute la résolution. Le solveur commence par orienter les arêtes avant de construire les principaux blocs.\r
\r
Dans Petrus, l'EO intervient **après** la construction du bloc 2×2×3.\r
\r
Cette différence donne à Petrus une identité particulière. Le solveur commence par construire une structure relativement importante, puis utilise l'orientation des arêtes pour simplifier la résolution du reste du cube.\r
\r
## Pourquoi faire l'EO après le bloc ?\r
\r
Faire l'EO après avoir construit un gros bloc présente un avantage important : le solveur possède déjà une structure solide sur laquelle s'appuyer.\r
\r
Il n'a donc pas besoin de penser simultanément à l'orientation de toutes les arêtes et à la construction de son bloc initial. Ces deux problèmes sont séparés.\r
\r
Le premier objectif est simplement de construire le 2×2×3. Une fois cette structure obtenue, le solveur peut se concentrer sur l'orientation des arêtes restantes.\r
\r
Cette organisation réduit donc une partie de la complexité mentale. Le solveur traite les problèmes les uns après les autres plutôt que d'essayer de tout résoudre simultanément.\r
\r
## L'EO et les mouvements F/B\r
\r
Comme dans ZZ, l'orientation des arêtes a des conséquences sur les mouvements qui peuvent être utilisés efficacement par la suite.\r
\r
Une fois les arêtes orientées, certaines manipulations deviennent plus simples et d'autres peuvent perturber l'orientation obtenue. Le solveur peut donc limiter son ensemble de mouvements pour conserver cet état.\r
\r
C'est une idée commune à Petrus et ZZ : **l'orientation des arêtes n'est pas seulement une étape esthétique, elle sert à réduire la complexité des étapes suivantes**.\r
\r
La différence est que ZZ paie ce coût immédiatement, tandis que Petrus attend d'avoir déjà construit son bloc 2×2×3 avant de réaliser cette orientation.\r
\r
## Finir les deux premières couches\r
\r
Après l'EO, le solveur doit terminer la structure correspondant aux deux premières couches.\r
\r
Cette partie ressemble davantage à une résolution par blocs qu'à un F2L classique. Le solveur dispose déjà d'un gros bloc 2×2×3 et d'arêtes correctement orientées. Il peut donc utiliser ces contraintes pour résoudre progressivement les pièces restantes.\r
\r
L'objectif est de terminer les deux premières couches sans détruire le bloc initial.\r
\r
Là encore, la méthode privilégie fortement la compréhension intuitive. Plutôt que de mémoriser immédiatement une grande bibliothèque d'algorithmes, le solveur apprend à déplacer les pièces de manière à les insérer dans les structures déjà construites.\r
\r
Cette approche peut demander davantage de réflexion pendant une résolution, mais elle permet de développer une compréhension profonde du fonctionnement du cube.\r
\r
## La dernière couche\r
\r
Une fois les deux premières couches terminées, Petrus peut utiliser une dernière couche relativement classique.\r
\r
Selon la variante et le niveau du solveur, différentes approches sont possibles. Il est possible d'utiliser des techniques proches de celles rencontrées dans d'autres méthodes, notamment des algorithmes d'orientation et de permutation de la dernière couche.\r
\r
Un pratiquant peut donc combiner Petrus avec des algorithmes connus de CFOP ou d'autres méthodes. Il n'est pas nécessaire que toute la résolution utilise exclusivement des techniques spécifiques à Petrus.\r
\r
Cela permet également une progression progressive. On peut apprendre la logique de construction des blocs et de l'EO tout en utilisant une méthode de dernière couche déjà connue.\r
\r
## Petrus et les algorithmes\r
\r
Une caractéristique importante de Petrus est son faible besoin en algorithmes par rapport à une approche Full CFOP.\r
\r
CFOP complet demande 57 algorithmes OLL et 21 algorithmes PLL, auxquels s'ajoutent les nombreuses situations F2L que le solveur peut apprendre progressivement.\r
\r
Petrus repose beaucoup plus sur la compréhension et la résolution intuitive des blocs. Il est donc possible de pratiquer la méthode avec relativement peu de formules.\r
\r
Cela ne signifie pas que Petrus ne peut pas utiliser d'algorithmes. Au contraire, les solveurs expérimentés peuvent utiliser des algorithmes spécifiques pour accélérer certaines situations. Mais l'apprentissage initial peut rester très orienté vers la compréhension plutôt que vers la mémorisation.\r
\r
Cette caractéristique fait de Petrus une méthode particulièrement intéressante pour apprendre à « lire » un cube.\r
\r
## La reconnaissance visuelle\r
\r
La reconnaissance visuelle joue un rôle énorme dans Petrus.\r
\r
Le solveur doit constamment identifier les pièces qui peuvent être assemblées, prévoir leur interaction avec le bloc existant et anticiper les conséquences de ses mouvements.\r
\r
Cette façon de travailler est différente d'une méthode très algorithmique. Dans une méthode comme CFOP, une grande partie de la résolution peut être décrite en termes de reconnaissance de cas : « je vois cette configuration, donc j'utilise cet algorithme ».\r
\r
Dans Petrus, une plus grande partie de la résolution peut être pensée comme un problème de construction : « ces pièces doivent former mon prochain bloc, comment puis-je les réunir sans casser ce que j'ai déjà fait ? ».\r
\r
Cette différence explique pourquoi Petrus peut être extrêmement formateur même lorsqu'elle n'est pas la méthode la plus populaire pour les speedsolves modernes.\r
\r
## Petrus contre CFOP\r
\r
La différence entre Petrus et CFOP est particulièrement nette dès les premières secondes de la résolution.\r
\r
CFOP commence par une Cross. Petrus commence par un bloc 2×2×2.\r
\r
CFOP cherche ensuite à construire les deux premières couches avec quatre paires F2L. Petrus agrandit d'abord son bloc en 2×2×3, puis utilise l'EO avant de terminer les structures restantes.\r
\r
CFOP est donc plus standardisé et très fortement optimisé pour le speedcubing. Petrus est plus libre et demande davantage de raisonnement intuitif.\r
\r
Cela ne signifie pas que Petrus est nécessairement lente. Une résolution efficace peut se situer autour de **45 à 60 mouvements**, selon le scramble, la solution choisie et le niveau du pratiquant. Cependant, le nombre de mouvements n'est qu'un indicateur parmi d'autres. La facilité d'exécution, la fluidité et la reconnaissance visuelle jouent également un rôle important.\r
\r
## Petrus contre Roux\r
\r
Petrus et Roux partagent une philosophie commune : toutes deux reposent fortement sur la construction de blocs.\r
\r
Cependant, leur ordre de résolution est différent.\r
\r
Roux construit généralement deux blocs 1×2×3 opposés, puis résout les quatre coins de la dernière couche avec CMLL et termine avec LSE.\r
\r
Petrus commence beaucoup plus petit avec un bloc 2×2×2, l'agrandit en 2×2×3, puis introduit l'EO avant de terminer les deux premières couches et la dernière couche.\r
\r
On peut donc dire que Roux pousse davantage la philosophie des blocs jusqu'à la fin de la résolution, tandis que Petrus combine **blocs + orientation des arêtes**.\r
\r
## Petrus contre ZZ\r
\r
La comparaison avec ZZ est particulièrement intéressante parce que les deux méthodes utilisent l'EO.\r
\r
La différence principale est le moment où cette EO intervient.\r
\r
ZZ commence par l'orientation des arêtes, puis construit l'EOLine et poursuit la résolution dans un ensemble de mouvements fortement restreint.\r
\r
Petrus commence par construire un bloc 2×2×2, puis l'agrandit en 2×2×3. Ce n'est qu'après cette construction que le solveur réalise l'EO.\r
\r
On peut donc considérer Petrus comme une méthode qui combine deux grandes idées : **la construction de blocs de type Roux et l'orientation des arêtes de type ZZ**.\r
\r
Cette combinaison est justement ce qui rend Petrus intéressante sur le plan pédagogique. Elle montre comment deux concepts fondamentaux du speedcubing peuvent être intégrés dans une même méthode.\r
\r
## Pourquoi Petrus est-elle moins utilisée aujourd'hui ?\r
\r
Petrus a joué un rôle important dans l'histoire des méthodes de résolution et reste une méthode très intéressante pour développer certaines compétences, mais elle est moins représentée dans le speedcubing moderne que CFOP ou Roux.\r
\r
L'une des raisons est que CFOP possède un écosystème extrêmement développé. Les algorithmes, les techniques F2L, les finger tricks et les méthodes d'entraînement sont largement étudiés et optimisés.\r
\r
Petrus demande davantage de résolution intuitive et offre moins de situations standardisées. Cela peut être un avantage pour la compréhension, mais rend plus difficile la création d'un système d'apprentissage entièrement basé sur la mémorisation et la reconnaissance instantanée des cas.\r
\r
Elle reste néanmoins très intéressante pour quelqu'un qui souhaite développer une compréhension profonde du cube plutôt que simplement apprendre une succession de formules.\r
\r
## Petrus comme méthode pédagogique\r
\r
La principale force de Petrus est peut-être justement son intérêt pédagogique.\r
\r
Elle oblige le solveur à réfléchir en trois dimensions. Construire un bloc 2×2×2 puis l'agrandir en 2×2×3 demande de comprendre comment plusieurs pièces interagissent simultanément.\r
\r
L'EO apprend ensuite à considérer l'orientation des arêtes comme une propriété indépendante de leur position.\r
\r
Enfin, la résolution du reste du cube montre comment les contraintes créées précédemment peuvent être exploitées pour simplifier la suite.\r
\r
Petrus permet donc d'apprendre plusieurs concepts fondamentaux que l'on retrouve dans les méthodes avancées : construction de blocs, préservation de structures, orientation des arêtes, restriction de mouvements, anticipation et résolution intuitive.\r
\r
## Attention au nom « Petrus »\r
\r
Comme pour « Fridrich » dans le cas de CFOP, **Petrus est le nom d'une personne et non une notation de mouvement**.\r
\r
Lorsque l'on dit « méthode Petrus », on fait référence au système de résolution associé à Lars Petrus. Les mouvements utilisés à l'intérieur de cette méthode restent les notations classiques du Rubik's Cube : R, R', U, U', F, F', L, L', etc.\r
\r
Il ne faut donc pas interpréter « Petrus » comme un mouvement particulier. La notation des mouvements reste exactement la même quelle que soit la méthode utilisée.\r
\r
## Petrus résumé simplement\r
\r
La méthode Petrus peut être résumée comme une progression en quatre grandes étapes.\r
\r
On commence par construire un **bloc 2×2×2** dans un coin du cube. Ce bloc constitue la première structure solide de la résolution. Contrairement à une Cross, il s'agit d'un véritable volume de pièces assemblées.\r
\r
On agrandit ensuite ce bloc en **2×2×3**, en ajoutant les pièces nécessaires tout en conservant la structure déjà construite.\r
\r
Une fois ce gros bloc terminé, on réalise l'**EO**, c'est-à-dire l'orientation des arêtes. Cette étape rappelle ZZ, mais intervient beaucoup plus tard dans la résolution. Le solveur profite alors de la structure déjà construite pour simplifier la manipulation des pièces restantes.\r
\r
Enfin, il termine progressivement les **deux premières couches**, puis résout la **dernière couche** avec une méthode classique ou des techniques adaptées à son niveau.\r
\r
La philosophie de Petrus peut donc être résumée par une idée simple : **construire petit, agrandir, orienter, puis terminer**.\r
\r
Là où CFOP commence par une croix et cherche ensuite à remplir les couches avec des paires, Roux construit deux grands blocs et termine avec CMLL et LSE, et ZZ oriente les arêtes dès le départ, Petrus combine une construction progressive de blocs avec une orientation des arêtes réalisée au milieu de la résolution.\r
\r
C'est ce mélange qui fait son intérêt. Petrus n'est peut-être plus la méthode la plus courante pour les speedsolves modernes, mais elle reste une excellente méthode pour apprendre à observer le cube, à raisonner en blocs et à comprendre comment une décision prise au début peut simplifier plusieurs étapes ultérieures.\r
\r
En définitive, **Petrus est moins une méthode fondée sur la mémorisation qu'une méthode fondée sur la lecture du cube**. Elle demande au solveur de comprendre quelles pièces doivent être regroupées, comment préserver les structures déjà construites et comment utiliser l'orientation des arêtes pour réduire la complexité de la fin. C'est précisément cette dimension intuitive qui en fait une méthode particulièrement intéressante pour comprendre la logique profonde du Rubik's Cube.\r
`,i={lbl:{id:"lbl",name:"Méthode des couches (débutant)",aka:"Layer by Layer, « Beginner’s Method »",summary:"On construit le cube de bas en haut : première couche, deuxième couronne, puis dernière couche. Plus de mouvements que CFOP, beaucoup moins de formules.",article:e,demoNote:"La démo enchaîne des formules typiques. L’état de départ est l’inverse de cet enchaînement : le cube redevient résolu à la fin. Ce n’est pas « un mélange WCA + une vraie résolution débutant filmée », c’est un parcours pédagogique des gestes."},cfop:{id:"cfop",name:"CFOP (Fridrich)",aka:"Cross, F2L, OLL, PLL",summary:"Croix, puis paires coin+arête (F2L), puis orientation et permutation de la dernière couche. La méthode dominante en speedcubing 3×3.",article:n,demoNote:"Démo : Cross → une paire F2L → un OLL court → T-perm. L’état initial est l’inverse, pour finir résolu."},roux:{id:"roux",name:"Roux",aka:"Blocs + CMLL + LSE",summary:"Deux blocs 1×2×3, coins de dernière couche (CMLL), puis six arêtes via la tranche M (LSE). Pas de croix.",article:r,demoNote:"Blocs + Sune (à la place d’un vrai CMLL) + finition sans M. Pour voir un vrai LSE, il faudrait les coups de tranche, absents de cette démo 3D."},zz:{id:"zz",name:"ZZ",aka:"EOLine + blocs <R, U, L>",summary:"Orienter toutes les arêtes dès le départ (EOLine), puis résoudre surtout avec R, U et L. Début plus dur, suite plus fluide.",article:t,demoNote:"L’étape « EOLine » est un enchaînement qui oriente des arêtes (formule type OLL), pas une EOLine de compétition filmée. Inverse = cube de départ."},petrus:{id:"petrus",name:"Petrus",aka:"2×2×2 → 2×2×3 → EO → fin",summary:"Petit bloc, on l’agrandit, on oriente les arêtes au milieu, puis on termine. Très formateur, plus intuitif que mémorisation.",article:s,demoNote:"Mini-blocs + une formule d’orientation d’arêtes + une Sune. Départ = inverse, arrivée = résolu."}};export{i as M};
